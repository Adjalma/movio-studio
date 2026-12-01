import "server-only";
import Redis from "ioredis";
import { serverEnv } from "@/env.server";
import { ApiError } from "./api-response";

let redis: Redis | null = null;

function getRedis(): Redis {
  if (!redis) {
    redis = new Redis(serverEnv.REDIS_URL, { maxRetriesPerRequest: 1, connectTimeout: 3000, commandTimeout: 5000 });
  }
  return redis;
}

/**
 * Fixed-window rate limit backed by Redis (INCR + EXPIRE) — cheap and good
 * enough for the three surfaces the master doc calls out explicitly:
 * upload URL issuance, AI generation, and render creation (seção 16:
 * "Rate limit em upload URL, IA e criação de render").
 */
export async function enforceRateLimit(params: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<void> {
  const client = getRedis();
  const redisKey = `ratelimit:${params.key}`;

  const count = await client.incr(redisKey);
  if (count === 1) {
    await client.expire(redisKey, params.windowSeconds);
  }

  if (count > params.limit) {
    throw new ApiError(429, "rate_limited", "Muitas requisições. Aguarde um momento e tente novamente.");
  }
}
