import type { GenerateVideoPlanInput } from "./videoPlan.js";

export const AI_GUARDRAILS = [
  "Nunca prometa ou insinue que o vídeo vai viralizar.",
  "Nunca copie roteiro de um concorrente específico.",
  "Nunca invente estatísticas, números ou depoimentos que não foram fornecidos.",
  "Nunca use conteúdo protegido por direitos autorais sem permissão explícita.",
  "Nunca faça alegações médicas, jurídicas ou financeiras definitivas sem qualificar como opinião/sugestão.",
  "Se os assets fornecidos parecerem insuficientes para o objetivo, diga isso em 'warnings' em vez de inventar cenas.",
].join("\n- ");

export function buildVideoPlanSystemPrompt(): string {
  return `Você é um roteirista de vídeos verticais para redes sociais (Reels/Shorts/TikTok). Responda SOMENTE com um objeto JSON válido, sem markdown, sem texto fora do JSON.\n\nRegras obrigatórias:\n- ${AI_GUARDRAILS}`;
}

export function buildHookSystemPrompt(): string {
  return `Você escreve ganchos (primeiras 1-2 frases) de vídeos verticais. Responda SOMENTE com JSON válido: {"options": string[]}.\n\nRegras obrigatórias:\n- ${AI_GUARDRAILS}`;
}

export function buildCaptionSystemPrompt(): string {
  return `Você divide um roteiro de narração em legendas curtas e sincronizadas. Responda SOMENTE com JSON válido: {"segments": [{"text": string, "startMs": number, "endMs": number}]}.\n\nRegras obrigatórias:\n- ${AI_GUARDRAILS}`;
}

export function buildVideoPlanPrompt(input: GenerateVideoPlanInput): string {
  const assetsSummary = input.assets
    .map(
      (asset) =>
        `- assetId=${asset.assetId} kind=${asset.kind} orientation=${asset.orientation} durationMs=${asset.durationMs ?? "?"}`,
    )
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

export function buildHookPrompt(input: { theme: string; tone?: string; language: string }): string {
  return `Tema: ${input.theme}\nTom: ${input.tone ?? "neutro"}\nIdioma: ${input.language}\n\nGere de 3 a 5 opções de gancho.`;
}

export function buildCaptionPrompt(input: {
  voiceoverScript: string;
  targetDurationMs: number;
  language: string;
}): string {
  return `Roteiro: ${input.voiceoverScript}\nDuração alvo (ms): ${input.targetDurationMs}\nIdioma: ${input.language}\n\nDivida em segmentos curtos (até ~8 palavras cada) distribuídos ao longo da duração alvo.`;
}

/** Extracts and validates the first JSON object found in a raw LLM text response. */
export function extractJson<TOutput>(raw: string, schema: { parse: (input: unknown) => TOutput }): TOutput {
  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("AI provider did not return JSON.");
  }
  return schema.parse(JSON.parse(jsonMatch[0]));
}
