import type { Redis } from "ioredis";
import { checkFfmpegAvailable, checkFfprobeAvailable } from "@movio-studio/video-processing";
import { pingRedis } from "./redis.js";

export interface HealthCheckResult {
  status: "ok" | "degraded";
  service: "video-renderer";
  uptimeSeconds: number;
  checks: {
    redis: boolean;
    ffmpeg: boolean;
    ffprobe: boolean;
  };
}

export async function runHealthCheck(redis: Redis): Promise<HealthCheckResult> {
  const [redisOk, ffmpegOk, ffprobeOk] = await Promise.all([
    pingRedis(redis),
    checkFfmpegAvailable(),
    checkFfprobeAvailable(),
  ]);

  const allOk = redisOk && ffmpegOk && ffprobeOk;

  return {
    status: allOk ? "ok" : "degraded",
    service: "video-renderer",
    uptimeSeconds: Math.round(process.uptime()),
    checks: { redis: redisOk, ffmpeg: ffmpegOk, ffprobe: ffprobeOk },
  };
}
