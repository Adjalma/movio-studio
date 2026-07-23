# Movio Studio

**Transforme ideias e mídias em vídeos que prendem atenção.**

Movio Studio é uma plataforma SaaS de criação automatizada de vídeos verticais (Reels/Shorts) a partir de fotos, vídeos, áudio e um objetivo de conteúdo descrito pelo usuário.

> Status atual: **Fases 0–5 implementadas** (fundação, auth/projetos, upload de mídia, timeline/templates, renderização via fila, geração de roteiro por IA). Validado por `typecheck`/`lint`/testes unitários e build de produção do `apps/web` em todas as fases; auth/CRUD/upload/timeline também validados ao vivo via navegador. O render completo (`renderMedia` do Remotion dentro do container Docker do worker) e a UI/pipeline de IA **não foram exercidos ao vivo nesta sessão** — ver "Pendências" abaixo antes de considerar o MVP pronto para produção.

## Stack

- **Monorepo**: pnpm workspaces + Turborepo, TypeScript estrito.
- **Web**: Next.js (App Router), React, Tailwind CSS, Supabase Auth/SSR.
- **Worker**: Node.js + Docker, FFmpeg/FFprobe, Remotion (renderização server-side na Fase 4), BullMQ + Redis (fila, Fase 4).
- **Dados**: Supabase (PostgreSQL, Auth, Storage) com Row Level Security.

## Pré-requisitos

- Node.js 20+ (recomendado: 22 LTS)
- pnpm 11+ (`corepack enable` já resolve isso)
- Docker Desktop (para Redis, o worker via `docker-compose`, e o Supabase local via CLI)

## Setup

```bash
pnpm install

# Sobe um Supabase completo local (Postgres + Auth + Storage + Studio) via Docker
# e aplica todas as migrations em supabase/migrations/.
pnpm --filter @movio-studio/database exec supabase start

# A saída do comando acima imprime API_URL, ANON_KEY e SERVICE_ROLE_KEY locais.
cp .env.example .env
cp .env.example apps/web/.env.local
# preencha NEXT_PUBLIC_SUPABASE_URL=API_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY=ANON_KEY,
# SUPABASE_URL=API_URL e SUPABASE_SERVICE_ROLE_KEY=SERVICE_ROLE_KEY em ambos os arquivos
# (são valores de desenvolvimento local, não segredos reais — nunca use os
# equivalentes de um projeto Supabase de produção fora do `.env`/`.env.local`).
```

Supabase Studio local (útil para inspecionar tabelas/RLS manualmente): http://127.0.0.1:54323.

Para reaplicar as migrations do zero (apaga os dados locais): `pnpm --filter @movio-studio/database exec supabase db reset`. Para regenerar os tipos TypeScript a partir do schema: `pnpm db:types`.

## Rodando localmente

```bash
# Redis + worker de renderização (Docker)
pnpm docker:up

# Web (Next.js), fora do Docker
pnpm dev:web

# Alternativa: worker fora do Docker (precisa de ffmpeg/ffprobe instalados localmente)
pnpm dev:renderer
```

- Web: http://localhost:3000 (crie uma conta em `/signup` — um workspace pessoal é criado automaticamente)
- Worker health: http://localhost:3001/health
- Web health (liveness): http://localhost:3000/api/health
- Web health (readiness, checa Supabase): http://localhost:3000/api/health/ready

Para derrubar a infraestrutura Docker: `pnpm docker:down`.

## Scripts

Executados na raiz, via Turborepo (rodam no app/package relevante):

```bash
pnpm dev              # todos os apps em modo dev
pnpm dev:web          # apenas apps/web
pnpm dev:renderer     # apenas apps/video-renderer
pnpm build            # build de produção dos apps que possuem build
pnpm lint             # ESLint em todo o monorepo
pnpm typecheck        # tsc --noEmit em todo o monorepo
pnpm test             # Vitest em todo o monorepo
pnpm test:e2e         # Playwright (chega com o fluxo completo, Fase 1+)
pnpm db:types         # gera tipos TS a partir do schema Supabase local
pnpm db:migrate       # aplica migrations Supabase locais
pnpm db:reset         # reseta o banco Supabase local
pnpm docker:up        # sobe redis + video-renderer via docker-compose
pnpm docker:down      # derruba a infraestrutura Docker
pnpm renderer:health  # curl simplificado em http://localhost:3001/health
```

## Estrutura do monorepo

```text
movio-studio/
├── apps/
│   ├── web/                 # Next.js: painel, auth, APIs leves
│   └── video-renderer/      # Worker Node/Docker: fila e render
├── packages/
│   ├── database/            # Supabase clients, tipos, queries
│   ├── video-types/         # Schemas Zod e tipos da timeline
│   ├── video-compositions/  # Remotion: Root, templates, componentes visuais
│   ├── video-processing/    # Wrappers seguros de FFmpeg/FFprobe
│   ├── ai/                  # Contratos de providers de IA e TTS
│   ├── ui/                  # Componentes compartilhados (Button, cn, preset Tailwind)
│   └── config/              # tsconfig, ESLint e validação de env compartilhados
├── supabase/                # migrations, seed, config (schema completo + RLS desde a Fase 1)
├── docs/                    # architecture, security, video-pipeline, runbook
├── docker-compose.yml
└── .env.example
```

Detalhes de arquitetura, decisões técnicas e o mapeamento completo das fases estão em [`docs/architecture.md`](docs/architecture.md). Políticas de segurança e RLS em [`docs/security.md`](docs/security.md). O pipeline de vídeo (timeline → FFmpeg → Remotion) em [`docs/video-pipeline.md`](docs/video-pipeline.md). Procedimentos operacionais em [`docs/runbook.md`](docs/runbook.md).

## Testes e validação

```bash
pnpm typecheck
pnpm lint
pnpm test
```

Todos os três devem passar antes de qualquer entrega ser considerada concluída.

`pnpm build` do `apps/web` exige as variáveis obrigatórias de `env.server.ts` presentes no ambiente (inclusive `REDIS_URL`) — o Next.js avalia os módulos das rotas em build time, não só em runtime.

## Pendências antes de produção

- **Render completo não validado ao vivo**: o pipeline (`apps/video-renderer/src/render/renderPipeline.ts`) foi validado por typecheck/testes e pela criação/enfileiramento do job; a execução real do `renderMedia()` do Remotion dentro do container Docker (que depende do Chrome headless baixado via `ensureBrowser()` no build da imagem) ainda não foi exercida de ponta a ponta.
- **Provider de IA**: só Anthropic está implementado (`packages/ai/src/providers/anthropic.ts`); OpenAI/Perplexity/DeepSeek lançam erro claro de "não implementado" se selecionados via `AI_PROVIDER`.
- **TTS**: contrato pronto (`packages/ai/src/tts.ts`), nenhum provider concreto implementado — decisão de escopo, o master doc marca TTS como opcional na Fase 5.
- **Painel admin de jobs** (`/admin/renders`, seção 16 do doc mestre): não implementado.
- **Observabilidade** (Sentry, métricas, limpeza automática de jobs travados): não implementado — `docs/runbook.md` descreve o diagnóstico manual disponível hoje.
