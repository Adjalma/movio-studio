import { z } from "zod";
import type { AiProvider } from "./videoPlan.js";
import type { TtsProvider } from "./tts.js";

export const aiProviderNameSchema = z.enum(["openai", "anthropic", "perplexity", "deepseek"]);
export type AiProviderName = z.infer<typeof aiProviderNameSchema>;

export const ttsProviderNameSchema = z.enum(["elevenlabs", "openai"]);
export type TtsProviderName = z.infer<typeof ttsProviderNameSchema>;

type AiProviderFactory = () => AiProvider;
type TtsProviderFactory = () => TtsProvider;

const aiProviderFactories = new Map<AiProviderName, AiProviderFactory>();
const ttsProviderFactories = new Map<TtsProviderName, TtsProviderFactory>();

/** Registers a concrete AI provider implementation (wired up in Fase 5). */
export function registerAiProvider(name: AiProviderName, factory: AiProviderFactory): void {
  aiProviderFactories.set(name, factory);
}

/** Registers a concrete TTS provider implementation (wired up in Fase 5). */
export function registerTtsProvider(name: TtsProviderName, factory: TtsProviderFactory): void {
  ttsProviderFactories.set(name, factory);
}

export function createAiProvider(name: AiProviderName): AiProvider {
  const factory = aiProviderFactories.get(name);
  if (!factory) {
    throw new Error(
      `AI provider "${name}" has no registered implementation yet. ` +
        `Provider wiring lands in Fase 5 (IA e TTS) of the master doc.`,
    );
  }
  return factory();
}

export function createTtsProvider(name: TtsProviderName): TtsProvider {
  const factory = ttsProviderFactories.get(name);
  if (!factory) {
    throw new Error(
      `TTS provider "${name}" has no registered implementation yet. ` +
        `Provider wiring lands in Fase 5 (IA e TTS) of the master doc.`,
    );
  }
  return factory();
}
