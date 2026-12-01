import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parseEnv } from "@movio-studio/config/env";

// Exercises the same schema shape as env.ts without mutating global
// process.env (loadWorkerEnv() reads process.env directly by design).
const envSchema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  REDIS_URL: z.string().min(1),
});

describe("worker env schema", () => {
  it("accepts a fully configured environment", () => {
    const result = parseEnv(envSchema, {
      SUPABASE_URL: "https://supabase.example.invalid",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
      REDIS_URL: "redis://localhost:6379",
    });

    expect(result.SUPABASE_URL).toBe("https://supabase.example.invalid");
  });

  it("throws a readable error when required variables are missing", () => {
    expect(() => parseEnv(envSchema, {})).toThrow(/Invalid environment configuration/);
  });
});
