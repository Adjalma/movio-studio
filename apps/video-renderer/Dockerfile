# Build context is the monorepo root (see docker-compose.yml: `context: .`)
# so this image can install the workspace packages the worker depends on
# (@movio-studio/database, video-types, video-processing).
FROM node:22-bookworm-slim AS base

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    ffmpeg ca-certificates \
    # Remotion renders with a headless Chrome instance (@remotion/renderer) —
    # this is the shared-library set Remotion's own Docker guide lists as
    # required on Debian slim images.
    libnss3 libnspr4 libdbus-1-3 libatk1.0-0 libatk-bridge2.0-0 libcups2 \
    libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 \
    libgbm1 libasound2 libpango-1.0-0 libcairo2 libatspi2.0-0 fonts-liberation \
  && rm -rf /var/lib/apt/lists/*

RUN corepack enable && corepack prepare pnpm@11.3.0 --activate

WORKDIR /app

FROM base AS deps
COPY . .
RUN pnpm install --frozen-lockfile
# Downloads Remotion's bundled Chrome Headless Shell once at build time so
# the first render doesn't pay that cost (and doesn't need network access
# at runtime in a locked-down deploy environment).
RUN pnpm --filter @movio-studio/video-renderer exec node -e \
    "require('@remotion/renderer').ensureBrowser().then(() => process.exit(0))"

FROM deps AS runtime
RUN useradd --create-home --uid 10001 movio \
  && mkdir -p /tmp/movio \
  && chown -R movio:movio /tmp/movio /app

USER movio
ENV NODE_ENV=production
ENV RENDERER_TEMP_DIR=/tmp/movio
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3001/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["pnpm", "--filter", "@movio-studio/video-renderer", "start"]
