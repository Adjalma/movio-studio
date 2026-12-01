import { afterEach, describe, expect, it, vi } from "vitest";
import { createConfiguredAiProvider } from "../factory.js";
import { createHttpTtsProvider } from "./ttsHttp.js";

afterEach(() => vi.unstubAllGlobals());

describe("chat gateway configuration", () => {
  for (const [provider, endpoint] of [
    ["openai", "https://api.openai.com/v1/chat/completions"],
    ["perplexity", "https://api.perplexity.ai/chat/completions"],
    ["deepseek", "https://api.deepseek.com/chat/completions"],
  ] as const) {
    it(`validates a structured response from ${provider}`, async () => {
      const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
        choices: [{ message: { content: '{"options":["Synthetic hook"]}' } }],
      })));
      vi.stubGlobal("fetch", fetchMock);
      const ai = createConfiguredAiProvider({ AI_PROVIDER: provider, OPENAI_API_KEY: "test-only", PERPLEXITY_API_KEY: "test-only", DEEPSEEK_API_KEY: "test-only" });
      expect(await ai.generateHook({ theme: "Synthetic", language: "en" })).toEqual({ options: ["Synthetic hook"] });
      expect(fetchMock).toHaveBeenCalledWith(endpoint, expect.objectContaining({ method: "POST" }));
    });
  }
  it("validates the full generated video plan and rejects malformed output", async () => {
    const assetId = "11111111-1111-4111-8111-111111111111";
    const output = { title: "Synthetic title", hook: "Synthetic hook", cta: "Finish", scenes: [{ assetId, durationMs: 1000 }], warnings: [] };
    const mock = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(output) } }] })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: '{"title":"invalid"}' } }] })));
    vi.stubGlobal("fetch", mock);
    const ai = createConfiguredAiProvider({ AI_PROVIDER: "openai", OPENAI_API_KEY: "test-only" });
    const input = { theme: "Synthetic", objective: "Demo", language: "en", targetDurationSeconds: 1, templateKey: "quick-list" as const, assets: [{ assetId, kind: "image" as const, durationMs: null, orientation: "portrait" as const }] };
    expect(await ai.generateVideoPlan(input)).toEqual(output);
    await expect(ai.generateVideoPlan(input)).rejects.toThrow();
  });
});
describe("TTS adapters", () => {
  for (const provider of ["openai", "elevenlabs"] as const) {
    it(`stores ${provider} audio through the scoped writer`, async () => {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "audio/mpeg" } })));
      const store = vi.fn().mockResolvedValue("synthetic/audio.mp3");
      const result = await createHttpTtsProvider({ provider, apiKey: "test-only", store }).synthesize({ text: "Olá", language: "pt-BR" });
      expect(result.storagePath).toBe("synthetic/audio.mp3");
      expect(store).toHaveBeenCalledWith(new Uint8Array([1, 2, 3]), "audio/mpeg");
    });
  }
  it("does not store audio on provider failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("private details", { status: 429 })));
    const store = vi.fn();
    await expect(createHttpTtsProvider({ provider: "openai", apiKey: "test-only", store }).synthesize({ text: "hello", language: "en" })).rejects.toThrow("429");
    expect(store).not.toHaveBeenCalled();
  });
});
