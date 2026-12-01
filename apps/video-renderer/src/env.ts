import { z } from "zod";
import { parseEnv } from "@movio-studio/config/env";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  REDIS_URL: z.string().min(1),
  /** Shared secret for apps/web -> worker server-to-server calls (e.g. POST /internal/probe-asset). */
  INTERNAL_API_SECRET: z.string().min(16),
  RENDERER_BROWSER_EXECUTABLE: z.string().min(1).optional(),
  RENDERER_CONCURRENCY: z.coerce.number().int().positive().default(1),
  RENDERER_TEMP_DIR: z.string().min(1).default("/tmp/movio"),
  RENDER_TIMEOUT_MS: z.coerce.number().int().positive().default(900_000),
  SIGNED_URL_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
  HEALTH_PORT: z.coerce.number().int().positive().default(3001),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type WorkerEnv = z.infer<typeof envSchema>;

/**
 * The worker must not start without these — it has no UI to surface a
 * misconfiguration later, so we fail fast at boot with a readable message
 * (see index.ts).
 */
export function loadWorkerEnv(): WorkerEnv {
  return parseEnv(envSchema, process.env);
}
