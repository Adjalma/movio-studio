import { loadWorkerEnv } from "./env.js";
import { createLogger } from "./logger.js";
import { createRedisConnection } from "./redis.js";
import { createHttpServer } from "./httpServer.js";
import { createWorkerSupabaseClient } from "./supabaseAdmin.js";
import { reconcileJobFailure } from "./render/reconcile.js";
import { createRenderWorker } from "./render/queue.js";

function main() {
  const env = loadWorkerEnv();
  const logger = createLogger(env.LOG_LEVEL);

  const redis = createRedisConnection(env.REDIS_URL);
  redis.on("error", (error) => logger.error({ err: error }, "redis connection error"));



  const supabase = createWorkerSupabaseClient(env);

  // BullMQ's Worker holds its Redis connection open in blocking mode
  // (BRPOPLPUSH) while waiting for jobs — it needs a dedicated connection,
  // not the one used for health-check PINGs above.
  const { worker: renderWorker, retryQueue } = createRenderWorker({
    redisConnection: redis.duplicate(),
    supabase,
    logger,
    concurrency: env.RENDERER_CONCURRENCY,
    tempDir: env.RENDERER_TEMP_DIR,
    renderTimeoutMs: env.RENDER_TIMEOUT_MS,
    browserExecutable: env.RENDERER_BROWSER_EXECUTABLE,
  });

  const httpServer = createHttpServer({
    redis, logger, port: env.HEALTH_PORT, internalApiSecret: env.INTERNAL_API_SECRET,
    getMetrics: () => retryQueue.getJobCounts("waiting", "active", "delayed", "completed", "failed"),
  });
  let reconciling = false;
  const reconciliation = setInterval(async () => {
    if (reconciling) return;
    reconciling = true;
    try {
      const failed = await retryQueue.getFailed(0, 99);
      for (const job of failed) await reconcileJobFailure(supabase, job).catch(() => logger.warn({ jobId: job.id }, "terminal failure reconciliation deferred"));
    } catch { logger.warn("queue reconciliation unavailable"); }
    finally { reconciling = false; }
  }, 60_000);
  reconciliation.unref();

  logger.info(
    { concurrency: env.RENDERER_CONCURRENCY, tempDir: env.RENDERER_TEMP_DIR },
    "video-renderer is up (/health, /internal/probe-asset, render queue consumer).",
  );

  const shutdown = (signal: NodeJS.Signals) => {
    logger.info({ signal }, "shutting down");
    clearInterval(reconciliation);
    httpServer.close();
    Promise.all([renderWorker.close(), retryQueue.close(), redis.quit()])
      .catch((error: unknown) => logger.error({ err: error }, "error during shutdown"))
      .finally(() => process.exit(0));
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

try {
  main();
} catch (error) {
  console.error("video-renderer failed to start:", error instanceof Error ? error.message : error);
  process.exit(1);
}
