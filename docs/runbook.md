# Runbook — Movio Studio

> Procedimentos operacionais para o MVP; utilize apenas infraestrutura isolada de desenvolvimento durante testes.

## Diagnóstico rápido (Fase 0 — disponível hoje)

```bash
# Worker (Redis, ffmpeg, ffprobe)
curl http://localhost:3001/health

# Web — liveness
curl http://localhost:3000/api/health

# Web — readiness (Supabase alcançável)
curl http://localhost:3000/api/health/ready

# Redis diretamente
docker compose exec redis redis-cli ping
```

Se `docker-compose` não estiver rodando: `pnpm docker:up`, depois `docker compose ps` para conferir que `redis` está `healthy` antes do `video-renderer` subir (o compose já expressa essa dependência via `depends_on: condition: service_healthy`).

## Job travado (Fase 4+)

**Sintoma**: `video_render_jobs.status = 'processing'` sem atualização de `progress`/`updated_at` por mais que um TTL razoável (ex.: 2× `RENDER_TIMEOUT_MS`).

**Procedimento**:
1. Consultar os estados recentes em `/admin/renders` com conta owner/admin.
2. Consultar `video_render_logs` e a saúde do worker.
3. O BullMQ detecta jobs com lock expirado, tenta recuperá-los e emite eventos
   de falha terminal. O worker reconcilia falhas confirmadas com o estado do
   banco (incluindo rechecagem periódica dos últimos 100 jobs falhos).
4. Jobs órfãos sem registro na fila ou registros em retrying exigem diagnóstico
   manual; não marque um job ativo como falho apenas por tempo de execução.

### Métricas internas

`GET /internal/metrics` no worker exige o header `x-internal-secret` com o
segredo compartilhado configurado. Responde somente com contagens de jobs
waiting/active/delayed/completed/failed e uptime. Não exponha este endpoint
publicamente nem registre o valor do segredo. Sentry e alertas externos são
opcionais e ainda não foram integrados.

## Job falho (Fase 4+)

1. Ler `error_code`/`error_message` em `video_render_jobs` e os últimos eventos em `video_render_logs` (nunca contêm URL assinada completa — ver `docs/security.md`).
2. Erros determinísticos (validação, asset ausente, timeline inválida, autorização) **não** devem ter sido re-tentados automaticamente — se `attempt > 1` para um desses, é bug na lógica de retry.
3. Erros transitórios (rede, timeout de upload, provider externo indisponível) podem ser re-enfileirados manualmente via `POST /api/projects/[id]/render/retry` (Fase 4) depois de confirmar que a causa raiz passou.

## Asset ausente (Fase 2+)

**Sintoma**: worker não consegue baixar um asset referenciado pela timeline (arquivo removido do Storage, ou `assetId` órfão).

1. Confirmar em `video_assets` se a linha existe e `deleted_at` é nulo.
2. Se o asset foi legitimamente excluído, a timeline que o referencia está inconsistente — isso deveria ter sido barrado na validação ao salvar a timeline (assetId precisa existir e pertencer ao projeto). Se passou, é bug de validação a corrigir, não algo para "contornar" no render.
3. Nunca gerar um placeholder silencioso no vídeo final — falhar o job com uma mensagem clara é preferível a entregar um vídeo com buraco.

## Falha de Storage (Supabase) (Fase 2+)

1. Checar status do Supabase (dashboard do projeto).
2. `GET /api/health/ready` no web já reporta `supabase_unreachable` se o endpoint de auth não responder — é um proxy razoável para "Supabase fora do ar", mas confirmar Storage especificamente se o sintoma for só upload/download falhando.
3. Uploads em andamento devem poder ser re-tentados pelo cliente sem duplicar o registro do asset (idempotência do lado do upload é responsabilidade da Fase 2).

## Falha de Redis (Fase 0+, fila a partir da Fase 4)

**Hoje (Fase 0)**: `GET /health` do worker reporta `checks.redis: false` se o `PING` falhar. O worker loga o erro de conexão (`redis.on('error', ...)`) mas não derruba o processo — ele tenta reconectar (comportamento padrão do `ioredis`).

1. `docker compose ps` — confirmar se o container `redis` está `healthy`.
2. `docker compose logs redis` para erros de inicialização (ex.: porta 6379 já em uso no host).
3. Reiniciar só o Redis: `docker compose restart redis`. Isso não deve exigir reiniciar o worker — a conexão `ioredis` reconecta sozinha.

## Falha de provider de IA (Fase 5+)

1. `ai_generations.status`/`error_message` registra a falha por chamada.
2. Uma falha de IA nunca deve corromper o projeto — o roteiro/timeline gerado só é aplicado depois de validado pelo mesmo `videoTimelineSchema` usado em qualquer edição manual. Se a IA falhar, o projeto permanece no estado anterior.
3. Trocar de provider é uma mudança de `AI_PROVIDER` no ambiente do worker/web — a abstração (`packages/ai`) existe exatamente para isso não exigir mudança de código de negócio.

## Worker indisponível

1. `GET /health` não responde → o processo pode estar down ou o container não subiu.
2. `docker compose logs video-renderer` — erro mais comum na Fase 0 é env obrigatória faltando (`SUPABASE_SERVICE_ROLE_KEY`, `REDIS_URL`) — o processo sai com `process.exit(1)` e uma mensagem legível listando exatamente o que falta, não um stack trace genérico.
3. `docker compose restart video-renderer` depois de corrigir o `.env`.

## Arquivo final corrompido (Fase 4+)

1. O worker deve validar o MP4 de saída (via `ffprobe`) antes de fazer upload e marcar o job como `completed` — um arquivo corrompido não deveria nunca chegar ao Storage marcado como sucesso.
2. Se acontecer mesmo assim: tratar como job falho (`error_code = 'invalid_output'`), não como sucesso parcial.

## Limpeza de temporários

- Diretório por job: `RENDERER_TEMP_DIR/{job_id}` (default `/tmp/movio/{job_id}`).
- O worker deve limpar esse diretório em **todos** os caminhos de saída (sucesso, falha, cancelamento) — isso é responsabilidade de um `finally` no pipeline de render (Fase 4), não best-effort.
- Diagnóstico manual: `docker compose exec video-renderer ls /tmp/movio` — diretórios órfãos indicam um bug de limpeza ou um `SIGKILL` externo ao processo (ex.: OOM killer) que pulou o `finally`.

## Rollback de deploy

- **Web (Vercel)**: usar o dashboard da Vercel para reverter para o deployment anterior — é instantâneo e não requer rebuild.
- **Worker**: manter a imagem Docker anterior taggeada (ex.: `movio-video-renderer:previous`) antes de cada deploy; rollback é reapontar o serviço (Railway/Render/Fly/ECS) para essa tag.
- Migrations do Supabase são a parte mais delicada de um rollback — evitar migrations destrutivas (`DROP COLUMN`, etc.) sem uma migration de reversão preparada antes do deploy, não depois.
