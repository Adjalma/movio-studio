import type { AiProvider } from "./videoPlan.js";
import { createAnthropicProvider } from "./providers/anthropic.js";
import { aiProviderNameSchema, type AiProviderName } from "./providerRegistry.js";

export interface AiProviderEnvConfig {
  AI_PROVIDER?: string;
  AI_MODEL?: string;
  ANTHROPIC_API_KEY?: string;
}

const DEFAULT_MODELS: Record<AiProviderName, string> = {
  anthropic: "claude-sonnet-5",
  openai: "gpt-5",
  perplexity: "sonar",
  deepseek: "deepseek-chat",
};

/**
 * Builds the configured AiProvider straight from env vars — only
 * "anthropic" has a real implementation right now (see
 * providers/anthropic.ts); the others throw a clear "not implemented yet"
 * error rather than silently falling back to a fake provider.
 */
export function createConfiguredAiProvider(env: AiProviderEnvConfig): AiProvider {
  const providerName = aiProviderNameSchema.parse(env.AI_PROVIDER ?? "anthropic");
  const model = env.AI_MODEL ?? DEFAULT_MODELS[providerName];

  if (providerName === "anthropic") {
    if (!env.ANTHROPIC_API_KEY) {
      throw new Error("ANTHROPIC_API_KEY is required when AI_PROVIDER=anthropic.");
    }
    return createAnthropicProvider({ apiKey: env.ANTHROPIC_API_KEY, model });
  }

  throw new Error(
    `AI provider "${providerName}" has no implementation yet — only "anthropic" is wired up. ` +
      `Set AI_PROVIDER=anthropic, or implement packages/ai/src/providers/${providerName}.ts.`,
  );
}
