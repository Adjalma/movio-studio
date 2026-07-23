# Segurança — Movio Studio

> Este documento cobre o modelo de segurança do produto completo (master doc, seções 7–8). A seção "Já implementado" no fim lista exatamente o que está de pé hoje (Fases 0–1: schema, RLS e grants reais). Buckets/upload (Fase 2) ainda são o contrato a seguir, não o estado atual.

## Segredos — nunca expostos

Os seguintes valores nunca devem aparecer em logs, código cliente, mensagens de erro ou documentação:

- `SUPABASE_SERVICE_ROLE_KEY`
- Chaves de API de IA/TTS (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY`, etc.)
- Tokens de redes sociais (quando publicação automática existir)
- URLs assinadas completas (contêm token de acesso temporário)
- Segredos de cron/sessão/autenticação

Mecanismos já em vigor:

- `apps/web/src/env.server.ts` importa `"server-only"` — importar esse módulo de um Client Component quebra o build, então `SUPABASE_SERVICE_ROLE_KEY` não pode acidentalmente entrar no bundle do browser.
- `apps/web/src/env.client.ts` só aceita variáveis `NEXT_PUBLIC_*`.
- `packages/video-processing/src/logMask.ts` (`maskSensitiveText`) redige qualquer URL com parâmetros de assinatura (`token`, `signature`, `x-amz-signature`, `x-amz-credential`) antes de qualquer log ser persistido — usado por `runProcess` em todo stdout/stderr capturado.

## Buckets (Fase 2)

```text
video-project-assets/{workspace_id}/{project_id}/{asset_id}/{filename}
video-renders/{workspace_id}/{project_id}/{render_job_id}/video.mp4
video-renders/{workspace_id}/{project_id}/{render_job_id}/thumbnail.jpg
```

Todos privados. Acesso só via signed URL de curta duração (`SIGNED_URL_TTL_SECONDS`, default 3600s). O browser nunca lê/escreve direto sem passar por uma rota autenticada que emite a signed URL.

## Limites de upload (Fase 2)

| Tipo | Limite |
|---|---|
| Vídeo | 500 MB por arquivo |
| Imagem | 20 MB por arquivo |
| Áudio | 100 MB por arquivo |
| Assets por projeto | 30 |

MIME, extensão e tamanho são validados no servidor **antes** de emitir a signed URL de upload — nunca confiar apenas na validação do cliente.

## RLS (Row Level Security) — implementado na Fase 1

Toda tabela em `public` tem RLS ativa (`supabase/migrations/20260720000003_rls_policies.sql`) com políticas explícitas de `select`/`insert`/`update`/`delete` — onde uma operação não tem política, ela é negada por padrão para `authenticated`/`anon`.

Regra geral: um usuário só enxerga/edita linhas cujo `workspace_id` aparece em `workspace_members` para o seu `auth.uid()`. Isso é resolvido por três funções `SECURITY DEFINER` em `20260720000002_helper_functions.sql`:

- `is_workspace_member(workspace_id)` — member de qualquer papel.
- `can_edit_workspace(workspace_id)` — papel `owner`/`admin`/`editor` (bloqueia `viewer`).
- `is_workspace_admin(workspace_id)` — papel `owner`/`admin`.

Elas são `SECURITY DEFINER` de propósito: uma política em `workspace_members` que consultasse `workspace_members` através de uma função `SECURITY INVOKER` reaplicaria RLS na subconsulta e recursaria sobre a própria política — rodar como definer evita isso (padrão recomendado pela própria Supabase).

Tabela → regra de acesso:

| Tabela | select | insert/update | delete |
|---|---|---|---|
| `profiles` | própria linha ou de quem compartilha workspace | própria linha (update) | — (cascata de `auth.users`) |
| `workspaces` | member | insert: `owner_id = auth.uid()`; update: admin | owner |
| `workspace_members` | member | admin | admin ou o próprio membro saindo |
| `video_projects` | member | editor+ | editor+ |
| `video_assets` | member | editor+ | editor+ |
| `video_timelines` | member (via `video_projects.workspace_id`) | editor+ (insert only) | — (append-only, sem update/delete) |
| `video_render_jobs` | member | editor+ | — |
| `video_render_logs` | member (via `video_render_jobs.workspace_id`) | — (só o worker, service role) | — |
| `video_templates` | qualquer `authenticated` | — (só migration) | — |
| `ai_generations` | member | editor+ (insert only) | — |

Além de RLS, as tabelas precisam de `GRANT` explícito para o role `authenticated` (`20260720000006_grants.sql`) — versões recentes do Supabase não expõem mais tabelas novas em `public` para `anon`/`authenticated` automaticamente; sem esse grant toda query retorna `permission denied for table ...` mesmo com a política RLS correta. Nenhum grant foi dado a `anon`: todas as rotas exigem sessão autenticada.

Validado de ponta a ponta contra um Postgres real (Supabase local): dois usuários diferentes só veem seus próprios workspaces/projetos; uma tentativa de `insert` cross-tenant é rejeitada com `42501`; um catálogo de templates é visível a qualquer autenticado; `anon` sem token é rejeitado com 401. O smoke test E2E (Playwright) em `apps/web` repete esse isolamento passando pela aplicação real, não só pelo banco.

## Execução de processos externos (FFmpeg/FFprobe)

- Único ponto de entrada: `runProcess()` em `packages/video-processing/src/safeSpawn.ts`.
- Usa `child_process.spawn()` com array de argumentos — nunca `exec()`, nunca `shell: true`. Reforçado por uma regra ESLint customizada (`no-restricted-syntax` em `packages/config/eslint/node.mjs`) que barra qualquer `.exec(...)`.
- `assertSafeMediaPath()` em `pathValidation.ts` garante que todo caminho de arquivo local processado é absoluto, está dentro do diretório temporário do job (`RENDERER_TEMP_DIR/{job_id}`) e tem uma extensão de mídia permitida — bloqueia path traversal vindo de um nome de arquivo malicioso.
- Timeout obrigatório em toda chamada (`RENDER_TIMEOUT_MS`, default 15min); o processo é morto (`SIGKILL`) se estourar.

## URLs externas

O worker não deve aceitar URLs arbitrárias como fonte de vídeo/imagem — apenas assetIds que existem e pertencem ao projeto/workspace autorizado, resolvidos para signed URLs pelo próprio backend (nunca fornecidos livremente pelo cliente).

## Já implementado

**Fase 0:**
- Separação `env.client.ts` / `env.server.ts` no web, com `server-only` como guardrail de build.
- Worker (`apps/video-renderer`) não sobe sem `SUPABASE_SERVICE_ROLE_KEY`, `REDIS_URL` e demais envs essenciais (`loadWorkerEnv()` falha o boot com mensagem legível).
- `runProcess`, `assertSafeMediaPath` e `maskSensitiveText` implementados e testados (`packages/video-processing`).
- `.env` e `.env.local` no `.gitignore`; `.env.example` sem valores reais.
- `createSupabaseServiceRoleClient` (service role) isolado em `packages/database`, nunca importado por código client-side.

**Fase 1:**
- RLS + grants em todas as tabelas (ver seção acima), validados contra um Postgres real.
- `video_timelines` é append-only por RLS (sem policy de update/delete), não só por convenção de código.
- `apps/web/src/lib/api-response.ts` nunca deixa uma `DatabaseQueryError` crua chegar ao cliente: `42501` vira `403`, "sem linha" vira `404`, qualquer outro erro de banco vira `500` genérico com o detalhe só no log do servidor (`console.error` com `requestId` para correlação).
- Middleware (`apps/web/src/middleware.ts`) redireciona sessão ausente para `/login` em rotas protegidas e sessão presente para `/dashboard` em `/login`/`/signup` — testado via Playwright, incluindo o caso de dois usuários diferentes não conseguirem ver o projeto um do outro através da aplicação real (não só via SQL direto).
