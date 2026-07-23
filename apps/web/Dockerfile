# Optional image for the integrated local `docker compose --profile full up`.
# Actual deploys target Vercel (see docs/architecture.md) — this Dockerfile
# is a local-dev convenience, not a production build.
FROM node:22-bookworm-slim AS base

RUN corepack enable && corepack prepare pnpm@11.3.0 --activate
WORKDIR /app

FROM base AS deps
COPY . .
RUN pnpm install --frozen-lockfile

EXPOSE 3000
CMD ["pnpm", "--filter", "@movio-studio/web", "dev"]
