import Anthropic from "@anthropic-ai/sdk";
import {
  captionInputSchema,
  captionOutputSchema,
  generateVideoPlanInputSchema,
  generateVideoPlanOutputSchema,
  hookInputSchema,
  hookOutputSchema,
  type AiProvider,
  type CaptionInput,
  type CaptionOutput,
  type GenerateVideoPlanInput,
  type GenerateVideoPlanOutput,
  type HookInput,
  type HookOutput,
} from "../videoPlan.js";
import {
  buildCaptionPrompt,
  buildCaptionSystemPrompt,
  buildHookPrompt,
  buildHookSystemPrompt,
  buildVideoPlanPrompt,
  buildVideoPlanSystemPrompt,
  extractJson,
} from "../promptShared.js";

async function callJson<TOutput>(params: {
  client: Anthropic;
  model: string;
  system: string;
  prompt: string;
  schema: { parse: (input: unknown) => TOutput };
}): Promise<TOutput> {
  const message = await params.client.messages.create({
    model: params.model,
    max_tokens: 2048,
    system: params.system,
    messages: [{ role: "user", content: params.prompt }],
  });

  const textBlock = message.content.find((block) => block.type === "text");
  const raw = textBlock && "text" in textBlock ? textBlock.text : "";
  return extractJson(raw, params.schema);
}

export function createAnthropicProvider(config: { apiKey: string; model: string }): AiProvider {
  const client = new Anthropic({ apiKey: config.apiKey });

  return {
    async generateVideoPlan(rawInput: GenerateVideoPlanInput): Promise<GenerateVideoPlanOutput> {
      const input = generateVideoPlanInputSchema.parse(rawInput);
      return callJson({
        client,
        model: config.model,
        system: buildVideoPlanSystemPrompt(),
        prompt: buildVideoPlanPrompt(input),
        schema: generateVideoPlanOutputSchema,
      });
    },

    async generateHook(rawInput: HookInput): Promise<HookOutput> {
      const input = hookInputSchema.parse(rawInput);
      return callJson({
        client,
        model: config.model,
        system: buildHookSystemPrompt(),
        prompt: buildHookPrompt(input),
        schema: hookOutputSchema,
      });
    },

    async generateCaptions(rawInput: CaptionInput): Promise<CaptionOutput> {
      const input = captionInputSchema.parse(rawInput);
      return callJson({
        client,
        model: config.model,
        system: buildCaptionSystemPrompt(),
        prompt: buildCaptionPrompt(input),
        schema: captionOutputSchema,
      });
    },
  };
}
