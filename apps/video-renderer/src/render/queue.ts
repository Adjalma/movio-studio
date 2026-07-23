import { Queue, Worker } from "bullmq";
import type { Redis } from "ioredis";
import type { MovioSupabaseClient } from "@movio-studio/database";
import { RENDER_QUEUE_NAME, type RenderJobPayload } from "@movio-studio/video-types";
import type { Logger } from "../logger.js";
import { processRenderJob, RetryableRenderError } from "./renderPipeline.js";

const MAX_RETRY_DELAY_MS = 60_000;
const BASE_RETRY_DELAY_MS = 5_000;

export function createRenderWorker(params: {
  redisConnection: Redis;
  supabase: MovioSupabaseClient;
  logger: Logger;
  concurrency: number;
  tempDir: string;
  renderTimeoutMs: number;
}): { worker: Worker<RenderJobPayload>; retryQueue: Queue<RenderJobPayload> } {
  // BullMQ Worker/Queue instances each need their own blocking Redis
  // connection — sharing one directly between them causes contention.
  const retryQueue = new Queue<RenderJobPayload>(RENDER_QUEUE_NAME, {
    connection: params.redisConnection.duplicate(),
  });

  const worker = new Worker<RenderJobPayload>(
    RENDER_QUEUE_NAME,
    async (job) => {
      try {
        await processRenderJob(job.data.renderJobId, {
          supabase: params.supabase,
          logger: params.logger,
          tempDir: params.tempDir,
          renderTimeoutMs: params.renderTimeoutMs,
        });
      } catch (error) {
        if (error instanceof RetryableRenderError) {
          const delayMs = Math.min(BASE_RETRY_DELAY_MS * 2 ** job.attemptsMade, MAX_RETRY_DELAY_MS);
          await retryQueue.add("render", job.data, { delay: delayMs, attempts: 1 });
          params.logger.info(
            { renderJobId: job.data.renderJobId, delayMs },
            "transient failure — scheduled retry",
          );
          return;
        }
        // Unexpected bug in the pipeline itself (not a classified render
        // failure, which processRenderJob already persisted to the DB and
        // swallowed) — let BullMQ record it too so it's visible in queue metrics.
        throw error;
      }
    },
    { connection: params.redisConnection, concurrency: params.concurrency },
  );

  worker.on("failed", (job, error) => {
    params.logger.error({ err: error, jobId: job?.id }, "render worker job failed unexpectedly");
  });

  return { worker, retryQueue };
}
