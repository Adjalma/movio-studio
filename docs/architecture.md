# Arquitetura — Movio Studio

## Visão geral

```text
Browser
  |
  | Upload autenticado / API
  v
Next.js Web App (apps/web) — App Router, Supabase Auth/SSR, API routes leves
  |
  | Supabase Auth / PostgreSQL / Storage
  v
Supabase
  |
  | Criação de render job (Fase 4)
  v
Redis + BullMQ (Fase 4)
  |
  | Consumo assíncrono
  v
Video Renderer Worker (apps/video-renderer, Docker)
  |
  | FFmpeg + FFprobe + Remotion (Fase 4)
  v
Supabase Storage (render final + thumbnail)
  |
  v
Web App: preview, download, aprovação
```

`apps/web` nunca renderiza vídeo completo. `apps/video-renderer` nunca depende de memória/estado do processo web — os dois só se falam via Supabase (linhas de `video_render_jobs`) e, a partir da Fase 4, via fila Redis/BullMQ.

## Pacotes e responsabilidades

| Pacote | Responsabilidade | Não faz |
|---|---|---|
| `packages/video-types` | Schema Zod da timeline (`videoTimelineSchema`), enums de status, transições de estado válidas de `video_render_jobs` | Não sabe nada de Supabase, FFmpeg ou React |
| `packages/database` | Factory de clients Supabase (`createSupabaseServiceRoleClient`, `createSupabaseAnonClient`), tipos gerados do schema (`db:types`) | Não expõe a service role key fora de contexto server-side |
| `packages/video-processing` | `runProcess` (spawn seguro, array de args, timeout, masking de logs), `probeMedia`/ffprobe, validação de paths locais | Não monta compositions React, não fala com Supabase |
| `packages/video-compositions` | Root Remotion + 5 templates + engine compartilhado (`TimelineRenderer`) que consome `{ timeline, assetUrls }` | Não busca assets — recebe URLs já resolvidas (ver "Contrato de composição" abaixo) |
| `packages/ai` | Contratos `AiProvider`/`TtsProvider`, schemas Zod de entrada/saída, registry de providers | Não implementa nenhum provider concreto ainda (Fase 5) |
| `packages/ui` | `Button`, `cn()`, preset Tailwind compartilhado | Não é um design system completo — cresce sob demanda |
| `packages/config` | tsconfig base, ESLint flat config (base/node/next), `parseEnv()` | — |

## Contrato de composição (Remotion)

Compositions não podem consultar Supabase (master doc, seção 12). Como a `videoTimelineSchema` referencia mídia por `assetId` (UUID), o worker resolve cada `assetId` para uma URL local/assinada válida durante todo o render **antes** de chamar `renderMedia()`, e passa isso como um mapa separado:

```ts
{ timeline: VideoTimeline, assetUrls: Record<assetId, url> }
```

Esse par é o `compositionInputPropsSchema` em `packages/video-compositions/src/schemas/timeline.schema.ts`. Os 5 templates (`quick-list`, `explainer-broll`, `before-after`, `social-proof`, `product-showcase`) são wrappers finos sobre um `TimelineRenderer` compartilhado — cada um adiciona só a decoração específica descrita na seção 10 do doc mestre (contador numérico, rótulos antes/depois, badge de resultado, etc.), evitando duplicar a lógica de cenas/áudio/overlays cinco vezes.

## Pacotes "source-only" e resolução de módulos

Todos os pacotes em `packages/*` exportam TypeScript diretamente (`"exports": {".": "./src/index.ts"}`), sem etapa de build própria. Cada consumidor resolve isso à sua maneira:

- **`apps/web`** (Next.js): `transpilePackages` no `next.config.mjs` inclui os pacotes internos — o bundler do Next compila o TS on-the-fly.
- **`apps/video-renderer`**: roda via `tsx` tanto em dev (`tsx watch`) quanto em produção (`tsx src/index.ts`, inclusive na imagem Docker) — `tsx` resolve e transpila os pacotes workspace no mesmo processo, sem precisar de uma etapa `tsc` de build separada para cada pacote.
- **`packages/video-compositions`**: consumido pelo `apps/video-renderer` (via `@remotion/renderer`, que faz seu próprio bundling com esbuild na Fase 4) e potencialmente pelo `apps/web` via `@remotion/player` para preview.

Essa escolha evita manter `dist/` de 7 pacotes internos sincronizado manualmente na Fase 0. Se o build de produção do worker precisar de uma imagem sem `tsx` (menor superfície, startup mais previsível), isso é revisitado na Fase 6 (preparação de produção) — está documentado aqui para não ser esquecido.

## Validação de ambiente

`packages/config/src/env.ts` expõe `parseEnv(schema, raw)`: valida com Zod e lança um erro legível listando exatamente quais variáveis faltam/estão erradas.

- **`apps/web`** separa `src/env.client.ts` (só `NEXT_PUBLIC_*`, seguro no bundle do browser) de `src/env.server.ts` (inclui `SUPABASE_SERVICE_ROLE_KEY`, importa `"server-only"` para que importar esse arquivo de um Client Component seja erro de build). A rota `/api/health` (liveness) não importa nenhum dos dois — só `/api/health/ready` faz `import()` dinâmico de `env.server`, então uma configuração inválida vira `503` limpo em vez de derrubar a rota inteira.
- **`apps/video-renderer`** valida no boot (`loadWorkerEnv()` dentro de um `try/catch` em `index.ts`) e sai com `process.exit(1)` e mensagem clara se `SUPABASE_SERVICE_ROLE_KEY`, `REDIS_URL` etc. não estiverem configurados — um processo sem UI não deve subir "quebrado silenciosamente".

## Health checks (Fase 0)

- `GET /api/health` (web): liveness pura, sem dependências externas.
- `GET /api/health/ready` (web): valida env + faz `fetch` com timeout de 3s em `${SUPABASE_URL}/auth/v1/health`.
- `GET /health` (worker, porta `HEALTH_PORT`, default `3001`): checa Redis (`PING`), `ffmpeg -version` e `ffprobe -version` via `packages/video-processing`. Processamento de fila (BullMQ) ainda não existe — chega na Fase 4 — então não há "jobs travados" para reportar ainda.

## Decisões técnicas registradas

- **Versões fixadas, não "latest"**: `zod@3.24.1`, `typescript@5.7.2`, `eslint@9.17.0`, `tailwindcss@3.4.17`, `next@15.1.3`, `react@19.0.0`, `remotion@4.0.290`, entre outras — fixadas deliberadamente em vez das últimas majors publicadas (ex.: zod 4, TypeScript 7, ESLint 10, Tailwind 4 já existem no registry), porque essas majors trazem mudanças de API ainda não validadas neste código. Revisar upgrade de major é uma decisão futura explícita, não um acidente de `^`/`latest`.
- **Sem overlap de cenas na timeline (MVP)**: `videoTimelineSchema` rejeita cenas cuja janela `[startMs, startMs+durationMs)` se sobrepõe a outra — overlays (texto, CTA, watermark, progress-bar) são a única forma de compor camadas simultâneas no MVP.
- **Canvas fixo 1080×1920@30fps**: validado como `z.literal` no schema, não como número livre — um canvas errado é rejeitado na validação da timeline, não descoberto no meio de um render.
- **`runProcess` é o único ponto de execução de binário externo**: `child_process.exec` e `shell: true` são proibidos (reforçado por uma regra ESLint custom em `packages/config/eslint/node.mjs`); toda chamada usa array de argumentos e tem timeout + masking de log.

## Auth, workspace e CRUD de projetos (Fase 1)

- **Um workspace pessoal por usuário, criado automaticamente.** O trigger `handle_new_user` (em `20260720000004_triggers.sql`) cria `profiles` + um `workspaces` pessoal + a linha de `workspace_members` (papel `owner`) no mesmo `insert` em `auth.users`. Não existe ainda um seletor de workspace na UI — `apps/web/src/lib/workspace.ts#getCurrentWorkspace()` pega o primeiro workspace visível via RLS (o pessoal, para um usuário novo). Um seletor de workspace real é trabalho futuro quando times/agências precisarem de múltiplos workspaces.
- **Server Actions para auth e criação, API routes para o resto.** `signIn`/`signUp`/`signOut` e a criação de projeto (`/projects/new`) são Server Actions (`"use server"`) — não fazem parte do contrato REST do master doc (seção 16) e não precisam de reuso programático. Listagem/leitura/edição/exclusão/duplicação de projeto são as rotas `/api/projects*` documentadas na seção 16, porque a Fase 2+ (upload, IA) precisa delas como endpoints HTTP reais, não só como Server Actions internas.
- **Autosave real, com indicador visível.** `ProjectEditForm` debounca 800ms e faz `PATCH /api/projects/[id]`, mostrando "Salvando…"/"Salvo"/"Erro ao salvar" — não um autosave "silencioso" que esconde falhas.
- **Grants explícitos além de RLS.** Ver `docs/security.md` — Supabase local/cloud recentes não expõem mais tabelas novas para `authenticated` automaticamente; RLS sozinha não é suficiente, é preciso `GRANT` também.
- **Validado com um Postgres real, não só por leitura de código.** As migrations rodam contra o Supabase local (`supabase start` + `supabase db reset`), os tipos em `packages/database/src/types/database.types.ts` são gerados a partir desse schema real (`pnpm db:types`), e o isolamento entre workspaces foi testado tanto via PostgREST direto quanto via um smoke test end-to-end em navegador (Playwright) cobrindo signup → criar projeto → autosave → listar → duplicar → excluir → logout → tentativa de acesso cross-tenant → login.

## Fases (do documento mestre)

0. **Fundação** — concluída.
1. **Dados, auth e projetos** — concluída (migrations, RLS, grants, CRUD, dashboard, autosave).
2. Upload e assets (Storage, signed URLs, FFprobe pós-upload).
3. Timeline e templates (storyboard, edição, preview).
4. Renderização (BullMQ, worker completo, FFmpeg, Remotion render).
5. IA e TTS (providers concretos, geração de roteiro).
6. Preparação de produção (observabilidade, runbook operacional, deploy).
