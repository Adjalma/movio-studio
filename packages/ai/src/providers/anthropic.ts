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

const GUARDRAILS = [
  "Nunca prometa ou insinue que o vídeo vai viralizar.",
  "Nunca copie roteiro de um concorrente específico.",
  "Nunca invente estatísticas, números ou depoimentos que não foram fornecidos.",
  "Nunca use conteúdo protegido por direitos autorais sem permissão explícita.",
  "Nunca faça alegações médicas, jurídicas ou financeiras definitivas sem qualificar como opinião/sugestão.",
  "Se os assets fornecidos parecerem insuficientes para o objetivo, diga isso em 'warnings' em vez de inventar cenas.",
].join("\n- ");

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
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("AI provider did not return JSON.");
  }

  return params.schema.parse(JSON.parse(jsonMatch[0]));
}

export function createAnthropicProvider(config: { apiKey: string; model: string }): AiProvider {
  const client = new Anthropic({ apiKey: config.apiKey });

  return {
    async generateVideoPlan(rawInput: GenerateVideoPlanInput): Promise<GenerateVideoPlanOutput> {
      const input = generateVideoPlanInputSchema.parse(rawInput);

      return callJson({
        client,
        model: config.model,
        system: `Você é um roteirista de vídeos verticais para redes sociais (Reels/Shorts/TikTok). Responda SOMENTE com um objeto JSON válido, sem markdown, sem texto fora do JSON.\n\nRegras obrigatórias:\n- ${GUARDRAILS}`,
        prompt: buildVideoPlanPrompt(input),
        schema: generateVideoPlanOutputSchema,
      });
    },

    async generateHook(rawInput: HookInput): Promise<HookOutput> {
      const input = hookInputSchema.parse(rawInput);
      return callJson({
        client,
        model: config.model,
        system: `Você escreve ganchos (primeiras 1-2 frases) de vídeos verticais. Responda SOMENTE com JSON válido: {"options": string[]}.\n\nRegras obrigatórias:\n- ${GUARDRAILS}`,
        prompt: `Tema: ${input.theme}\nTom: ${input.tone ?? "neutro"}\nIdioma: ${input.language}\n\nGere de 3 a 5 opções de gancho.`,
        schema: hookOutputSchema,
      });
    },

    async generateCaptions(rawInput: CaptionInput): Promise<CaptionOutput> {
      const input = captionInputSchema.parse(rawInput);
      return callJson({
        client,
        model: config.model,
        system: `Você divide um roteiro de narração em legendas curtas e sincronizadas. Responda SOMENTE com JSON válido: {"segments": [{"text": string, "startMs": number, "endMs": number}]}.\n\nRegras obrigatórias:\n- ${GUARDRAILS}`,
        prompt: `Roteiro: ${input.voiceoverScript}\nDuração alvo (ms): ${input.targetDurationMs}\nIdioma: ${input.language}\n\nDivida em segmentos curtos (até ~8 palavras cada) distribuídos ao longo da duração alvo.`,
        schema: captionOutputSchema,
      });
    },
  };
}

function buildVideoPlanPrompt(input: GenerateVideoPlanInput): string {
  const assetsSummary = input.assets
    .map((asset) => `- assetId=${asset.assetId} kind=${asset.kind} orientation=${asset.orientation} durationMs=${asset.durationMs ?? "?"}`)
    .join("\n");

  return `Tema: ${input.theme}
Objetivo: ${input.objective}
Público-alvo: ${input.targetAudience ?? "não informado"}
Tom: ${input.tone ?? "não informado"}
Idioma: ${input.language}
CTA desejado: ${input.cta ?? "sugira um"}
Duração alvo: ${input.targetDurationSeconds}s
Template: ${input.templateKey}
Instruções livres do usuário: ${input.freeformInstructions ?? "nenhuma"}

Assets disponíveis (${input.assets.length}):
${assetsSummary || "nenhum asset enviado ainda"}

Gere um objeto JSON com exatamente estes campos: title, hook, voiceoverScript (opcional), cta, scenes (array de objetos {assetId, durationMs, onScreenText opcional, suggestedSpeed opcional, suggestedEffect opcional} — use exatamente os valores de assetId listados acima, um por cena, na ordem que fizer mais sentido), musicMoodSuggestion (opcional), warnings (array de strings, pode ser vazio — avise aqui se não houver assets suficientes em vez de inventar cenas).`;
}
