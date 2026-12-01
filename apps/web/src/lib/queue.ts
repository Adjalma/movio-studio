import "server-only";
import { Queue } from "bullmq";
import Redis from "ioredis";
import { RENDER_QUEUE_NAME, type RenderJobPayload } from "@movio-studio/video-types";
import { serverEnv } from "@/env.server";

// Module-level singleton: Next.js keeps this module cached per server
// process, so this connection is reused across requests instead of opening
// a new one per API call.
let queue: Queue<RenderJobPayload> | null = null;

function getQueue(): Queue<RenderJobPayload> {
  if (!queue) {
    const connection = new Redis(serverEnv.REDIS_URL, { maxRetriesPerRequest: 1, connectTimeout: 3000, commandTimeout: 5000 });
    queue = new Queue<RenderJobPayload>(RENDER_QUEUE_NAME, { connection });
  }
  return queue;
}

export async function enqueueRenderJob(payload: RenderJobPayload): Promise<void> {
  await getQueue().add("render", payload, {
    jobId: payload.renderJobId,
    attempts: 1, // the worker owns retry decisions per-error (see docs/video-pipeline.md); BullMQ doesn't blindly retry everything.
    removeOnComplete: { age: 24 * 60 * 60 },
    removeOnFail: { age: 7 * 24 * 60 * 60 },
  });
}
