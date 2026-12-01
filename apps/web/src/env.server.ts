import "server-only";
import { z } from "zod";
import { parseEnv } from "@movio-studio/config/env";

/**
 * Server-only variables (never bundled to the browser). Importing this from
 * a "use client" component is a build error thanks to the server-only
 * package — that's intentional, it's the guardrail against leaking
 * SUPABASE_SERVICE_ROLE_KEY.
 */
const serverEnvSchema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  /**
   * Only needed in local dev when the worker runs in Docker: SUPABASE_URL
   * is typically `http://127.0.0.1:54321` there, which means "the
   * container itself" from inside the worker's container, not the host
   * running Supabase. Set this to `http://host.docker.internal:54321` so
   * signed URLs handed to the worker's /internal/probe-asset are reachable
   * from it. Unused (falls back to SUPABASE_URL) against a real Supabase
   * project, where the URL is a public host reachable from anywhere.
   */
  SUPABASE_URL_INTERNAL: z.string().url().optional(),
  REDIS_URL: z.string().min(1),
  AI_PROVIDER: z.enum(["openai", "anthropic", "perplexity", "deepseek"]).optional(),
  AI_MODEL: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  PERPLEXITY_API_KEY: z.string().optional(),
  DEEPSEEK_API_KEY: z.string().optional(),
  TTS_PROVIDER: z.enum(["openai", "elevenlabs"]).optional(),
  OPENAI_TTS_API_KEY: z.string().optional(),
  ELEVENLABS_API_KEY: z.string().optional(),
  /** Override to point AI_PROVIDER=openai at any OpenAI-compatible gateway instead of api.openai.com. */
  OPENAI_BASE_URL: z.string().url().optional(),
  SIGNED_URL_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
  /** Only required by routes that call the worker (e.g. asset upload completion). */
  INTERNAL_API_SECRET: z.string().min(16).optional(),
  WORKER_INTERNAL_URL: z.string().url().default("http://localhost:3001"),
});

export const serverEnv = parseEnv(serverEnvSchema, {
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_URL_INTERNAL: process.env.SUPABASE_URL_INTERNAL,
  REDIS_URL: process.env.REDIS_URL,
  AI_PROVIDER: process.env.AI_PROVIDER,
  AI_MODEL: process.env.AI_MODEL,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  PERPLEXITY_API_KEY: process.env.PERPLEXITY_API_KEY,
  DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
  TTS_PROVIDER: process.env.TTS_PROVIDER,
  OPENAI_TTS_API_KEY: process.env.OPENAI_TTS_API_KEY,
  ELEVENLABS_API_KEY: process.env.ELEVENLABS_API_KEY,
  OPENAI_BASE_URL: process.env.OPENAI_BASE_URL,
  SIGNED_URL_TTL_SECONDS: process.env.SIGNED_URL_TTL_SECONDS,
  INTERNAL_API_SECRET: process.env.INTERNAL_API_SECRET,
  WORKER_INTERNAL_URL: process.env.WORKER_INTERNAL_URL,
});
