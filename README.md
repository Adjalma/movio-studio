# Movio Studio

**Transforme ideias e mídias em vídeos que prendem atenção.**

Movio Studio é uma plataforma SaaS de criação automatizada de vídeos verticais (Reels/Shorts) a partir de fotos, vídeos, áudio e um objetivo de conteúdo descrito pelo usuário.

> **Status atual:** MVP em desenvolvimento (Fases 0–5, com upgrade de IA, TTS e operações).
> Build de produção do web, typecheck, lint e testes unitários executados.
> Render real de mídia sintética via Remotion/Chromium nativo e FFprobe validado
> sem Docker. O fluxo autenticado com Supabase, Redis, upload e render enfileirado
> requer infraestrutura isolada de desenvolvimento e ainda precisa de validação
> E2E nesta versão. As integrações de IA/TTS utilizam contratos HTTP testados com
> respostas simuladas; chamadas reais exigem credenciais próprias de desenvolvimento.

## Stack

- **Monorepo**: pnpm workspaces + Turborepo, TypeScript estrito.
- **Web**: Next.js (App Router), React, Tailwind CSS, Supabase Auth/SSR.
- **Worker**: Node.js + Docker, FFmpeg/FFprobe, Remotion (renderização server-side na Fase 4), BullMQ + Redis (fila, Fase 4).
- **Dados**: Supabase (PostgreSQL, Auth, Storage) com Row Level Security.

## Pré-requisitos

- Node.js 20+ (recomendado: 22 LTS)
- pnpm 11+ (`corepack enable` já resolve isso)
- Docker Desktop (opcional para o fluxo leve; necessário para o Supabase local e Redis/worker via Compose)
- FFmpeg/FFprobe e navegador compatível com Remotion (necessários para o worker nativo)

## Setup

### Desenvolvimento leve (sem Docker)

```bash
pnpm install --frozen-lockfile
pnpm --filter @movio-studio/web dev --hostname 127.0.0.1
```

A página inicial e `/api/health` devem responder HTTP 200. Sem Supabase de desenvolvimento,
`/api/health/ready` retorna 503 e os fluxos autenticados não estão disponíveis.
Esse modo é suficiente para trabalhar em código e executar a suíte unitária.

### Desenvolvimento integrado local (opcional)

Use exclusivamente infraestrutura isolada de desenvolvimento e dados sintéticos.
Nunca conecte credenciais, bancos, buckets, filas ou APIs de produção.

```bash
pnpm install --frozen-lockfile

# Sobe um Supabase completo local (Postgres + Auth + Storage + Studio) via Docker
# e aplica todas as migrations em supabase/migrations/.
pnpm --filter @movio-studio/database exec supabase start

# A saída do comando acima imprime API_URL, ANON_KEY e SERVICE_ROLE_KEY locais.
cp -n .env.example .env
cp -n .env.example apps/web/.env.local
# preencha NEXT_PUBLIC_SUPABASE_URL=API_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY=ANON_KEY,
# SUPABASE_URL=API_URL e SUPABASE_SERVICE_ROLE_KEY=SERVICE_ROLE_KEY em ambos os arquivos
# Use somente valores do Supabase local de desenvolvimento.
# Gere INTERNAL_API_SECRET com openssl rand -hex 32 e configure o mesmo valor
# em ambos os arquivos. Mantenha as variáveis opcionais não usadas comentadas.
```

Nunca versione `.env`, `.env.local` ou variantes com valores reais. O único modelo versionado é `.env.example`.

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
pnpm test:e2e         # reservado; não há suíte E2E implementada atualmente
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
│   ├── ai/                  # Providers de IA, TTS e conversão de plano em timeline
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

Todos os três devem passar antes de qualquer entrega ser considerada concluída. Os testes unitários utilizam fixtures sintéticas, chaves fictícias e domínios de exemplo; não exigem contas externas.

A suíte E2E de renderização permanece em aberto: veja [tarefa de validação ponta a ponta](docs/render-e2e-task.md).

`pnpm build` do `apps/web` exige as variáveis obrigatórias de `env.server.ts` presentes no ambiente (inclusive `REDIS_URL`) — o Next.js avalia os módulos das rotas em build time, não só em runtime.

## Recursos do upgrade

- **Render nativo:** configure `RENDERER_BROWSER_EXECUTABLE=/usr/bin/chromium`
  se houver Chromium no ambiente; o worker valida codec, resolução, FPS e
  duração via FFprobe antes do upload. Mídias ausentes falham explicitamente.
- **IA:** `AI_PROVIDER=anthropic|openai|perplexity|deepseek`, chave correspondente
  e `AI_MODEL` compatível. O usuário revisa o roteiro e aplica as cenas como
  nova versão da timeline, com validação de mídias pertencentes ao projeto.
- **TTS:** `TTS_PROVIDER=openai|elevenlabs` e respectivamente
  `OPENAI_TTS_API_KEY` ou `ELEVENLABS_API_KEY`. Gere narração a partir do texto
  revisado, armazene-a como mídia do projeto, selecione-a e salve a timeline.
  O texto será enviado ao provedor selecionado somente ao solicitar geração.
- **Admin:** `/admin/renders` lista os últimos 100 jobs do workspace para
  proprietários e administradores (sem dados de outros workspaces).
- **Operações:** métricas internas protegidas pelo segredo compartilhado;
  BullMQ identifica jobs travados, e falhas terminais confirmadas são
  reconciliadas no banco sem sobrescrever estados mais recentes.

### Smoke test de renderização real sem Docker

```bash
# Requer Chromium, FFmpeg/FFprobe e elegibilidade para Remotion.
RENDERER_BROWSER_EXECUTABLE=/usr/bin/chromium pnpm --filter @movio-studio/video-renderer smoke:render
```

Gera um MP4 de 1 s com mídia sintética embutida, valida metadados e thumbnail
e verifica rejeição de MP4 inválido. Não usa Supabase, Redis ou serviços
externos e limpa artefatos próprios ao terminar. A versão foi validada com
1080 × 1920, 30 fps, H.264 e AAC.

## Pendências antes de produção

- **E2E integrado:** executar o fluxo completo com Supabase/Redis isolados,
  armazenamento, fila e render real, incluindo cancelamento e retentativas.
  Ver [tarefa em aberto](docs/render-e2e-task.md).
- **IA/TTS:** validar chamadas reais e a interface autenticada com credenciais
  de desenvolvimento, sem dados de terceiros nem serviços de produção.
- **Observabilidade avançada:** Sentry/alertas externos e carga concorrente
  ainda precisam de configuração e validação. A reconciliação automática
  atual trata falhas confirmadas pela fila, não jobs órfãos sem registro nela.
- **Segurança operacional:** revisar implantação, licenças de terceiros,
  limites, monitoramento e política de retenção antes de oferecer o SaaS
  publicamente.

## Licenças e dados de desenvolvimento

As dependências de terceiros mantêm suas próprias licenças. Em particular, Remotion 4.0.290 possui licença própria, com condições de elegibilidade e uso comercial; consulte o arquivo `LICENSE.md` distribuído pelo pacote e confirme as condições aplicáveis antes de redistribuir ou executar comercialmente o produto. O código próprio do Movio Studio é disponibilizado sob a [licença MIT](LICENSE), que permite reutilização comercial observados os seus termos. A licença do código próprio não substitui as licenças das dependências. Consulte [os avisos de terceiros](THIRD_PARTY_NOTICES.md).

Para exemplos e avaliações, use somente dados artificiais e mídias geradas para o teste (por exemplo, padrões de cor e tons procedurais), sem arquivos de clientes, gravações pessoais, imagens de terceiros ou dados de produção. Não inclua artefatos de renderização nem segredos no Git.
