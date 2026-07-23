import { describe, expect, it } from "vitest";
import { createAiProvider, registerAiProvider } from "./providerRegistry.js";
import type { AiProvider } from "./videoPlan.js";

describe("provider registry", () => {
  it("throws a clear error for an unregistered provider", () => {
    expect(() => createAiProvider("deepseek")).toThrow(/no registered implementation/);
  });

  it("resolves a provider once registered", () => {
    const fakeProvider: AiProvider = {
      generateVideoPlan: async () => {
        throw new Error("not used in this test");
      },
      generateHook: async () => {
        throw new Error("not used in this test");
      },
      generateCaptions: async () => {
        throw new Error("not used in this test");
      },
    };

    registerAiProvider("perplexity", () => fakeProvider);

    expect(createAiProvider("perplexity")).toBe(fakeProvider);
  });
});
