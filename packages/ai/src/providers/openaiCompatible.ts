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

/**
 * Works with any gateway that speaks the OpenAI chat-completions contract —
 * the real OpenAI API, or a custom proxy/gateway (e.g. OpenRouter-style
 * "provider/model" routing) as long as it accepts
 * `{ model, messages: [{role, content}] }` at `endpoint` and returns
 * `{ choices: [{ message: { content } }] }`.
 */
async function callJson<TOutput>(params: {
  endpoint: string;
  apiKey: string;
  model: string;
  system: string;
  prompt: string;
  schema: { parse: (input: unknown) => TOutput };
}): Promise<TOutput> {
  const response = await fetch(params.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.apiKey}`,
    },
    body: JSON.stringify({
      model: params.model,
      messages: [
        { role: "system", content: params.system },
        { role: "user", content: params.prompt },
      ],
    }),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    throw new Error(`AI gateway request failed (${response.status}): ${bodyText.slice(0, 300)}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new Error("AI gateway response did not include choices[0].message.content.");
  }

  return extractJson(content, params.schema);
}

export function createOpenAiCompatibleProvider(config: {
  apiKey: string;
  endpoint: string;
  model: string;
}): AiProvider {
  return {
    async generateVideoPlan(rawInput: GenerateVideoPlanInput): Promise<GenerateVideoPlanOutput> {
      const input = generateVideoPlanInputSchema.parse(rawInput);
      return callJson({
        endpoint: config.endpoint,
        apiKey: config.apiKey,
        model: config.model,
        system: buildVideoPlanSystemPrompt(),
        prompt: buildVideoPlanPrompt(input),
        schema: generateVideoPlanOutputSchema,
      });
    },

    async generateHook(rawInput: HookInput): Promise<HookOutput> {
      const input = hookInputSchema.parse(rawInput);
      return callJson({
        endpoint: config.endpoint,
        apiKey: config.apiKey,
        model: config.model,
        system: buildHookSystemPrompt(),
        prompt: buildHookPrompt(input),
        schema: hookOutputSchema,
      });
    },

    async generateCaptions(rawInput: CaptionInput): Promise<CaptionOutput> {
      const input = captionInputSchema.parse(rawInput);
      return callJson({
        endpoint: config.endpoint,
        apiKey: config.apiKey,
        model: config.model,
        system: buildCaptionSystemPrompt(),
        prompt: buildCaptionPrompt(input),
        schema: captionOutputSchema,
      });
    },
  };
}
