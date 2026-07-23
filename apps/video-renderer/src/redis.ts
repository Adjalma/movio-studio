import { Redis } from "ioredis";

/**
 * `maxRetriesPerRequest: null` is required by BullMQ once the job queue is
 * wired up in Fase 4 — set now so this connection can be reused as-is.
 */
export function createRedisConnection(redisUrl: string): Redis {
  return new Redis(redisUrl, {
    maxRetriesPerRequest: null,
  });
}

export async function pingRedis(redis: Redis): Promise<boolean> {
  try {
    const result = await redis.ping();
    return result === "PONG";
  } catch {
    return false;
  }
}
