import type { AiProvider } from "./videoPlan.js";
import { createAnthropicProvider } from "./providers/anthropic.js";
import { createOpenAiCompatibleProvider } from "./providers/openaiCompatible.js";
import { aiProviderNameSchema, type AiProviderName } from "./providerRegistry.js";

export interface AiProviderEnvConfig {
  AI_PROVIDER?: string;
  AI_MODEL?: string;
  ANTHROPIC_API_KEY?: string;
  OPENAI_API_KEY?: string;
  /**
   * Defaults to the real OpenAI API. Override to point at any
   * OpenAI-compatible gateway (e.g. a custom multi-provider proxy) —
   * that's the whole reason this is configurable rather than hardcoded.
   */
  OPENAI_BASE_URL?: string;
}

const DEFAULT_MODELS: Record<AiProviderName, string> = {
  anthropic: "claude-sonnet-5",
  openai: "gpt-5",
  perplexity: "sonar",
  deepseek: "deepseek-chat",
};

const DEFAULT_OPENAI_ENDPOINT = "https://api.openai.com/v1/chat/completions";

/**
 * Builds the configured AiProvider straight from env vars. "anthropic" and
 * "openai" (which also covers any OpenAI-compatible gateway via
 * OPENAI_BASE_URL) have real implementations; "perplexity"/"deepseek"
 * throw a clear "not implemented yet" error rather than silently falling
 * back to a fake provider.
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

  if (providerName === "openai") {
    if (!env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is required when AI_PROVIDER=openai.");
    }
    return createOpenAiCompatibleProvider({
      apiKey: env.OPENAI_API_KEY,
      endpoint: env.OPENAI_BASE_URL ?? DEFAULT_OPENAI_ENDPOINT,
      model,
    });
  }

  throw new Error(
    `AI provider "${providerName}" has no implementation yet — only "anthropic" and "openai" ` +
      `(including OpenAI-compatible gateways via OPENAI_BASE_URL) are wired up.`,
  );
}
