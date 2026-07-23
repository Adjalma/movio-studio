import { z } from "zod";

/**
 * Validates a raw environment record against a Zod schema and fails fast
 * with a readable message. Each app defines its own schema (web vs. worker
 * need different required variables) and calls this at boot.
 */
export function parseEnv<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  raw: Record<string, string | undefined>,
): z.infer<TSchema> {
  const result = schema.safeParse(raw);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");

    throw new Error(
      `Invalid environment configuration. Fix the variables below and restart:\n${issues}`,
    );
  }

  return result.data;
}
