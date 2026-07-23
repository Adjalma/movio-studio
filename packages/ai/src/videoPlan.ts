import { z } from "zod";
import { templateKeySchema } from "@movio-studio/video-types";

/**
 * Summary of an asset the AI is allowed to reference. Never includes signed
 * URLs or storage paths — only what's needed to reason about pacing
 * (kind, duration, orientation).
 */
export const aiAssetSummarySchema = z.object({
  assetId: z.string().uuid(),
  kind: z.enum(["video", "image", "audio"]),
  durationMs: z.number().int().nonnegative().nullable(),
  orientation: z.enum(["portrait", "landscape", "square", "unknown"]),
});
export type AiAssetSummary = z.infer<typeof aiAssetSummarySchema>;

export const generateVideoPlanInputSchema = z.object({
  theme: z.string().min(1).max(500),
  objective: z.string().min(1).max(500),
  targetAudience: z.string().max(500).optional(),
  tone: z.string().max(200).optional(),
  language: z.string().min(2).max(10).default("pt-BR"),
  cta: z.string().max(200).optional(),
  targetDurationSeconds: z.number().int().positive().max(180),
  templateKey: templateKeySchema,
  assets: z.array(aiAssetSummarySchema).max(30),
  freeformInstructions: z.string().max(2000).optional(),
});
export type GenerateVideoPlanInput = z.infer<typeof generateVideoPlanInputSchema>;

export const planSceneSchema = z.object({
  assetId: z.string().uuid(),
  durationMs: z.number().int().positive(),
  onScreenText: z.string().max(220).optional(),
  suggestedSpeed: z.number().min(0.25).max(4).optional(),
  suggestedEffect: z
    .enum(["none", "zoom-in", "zoom-out", "pan-left", "pan-right", "ken-burns"])
    .optional(),
});
export type PlanScene = z.infer<typeof planSceneSchema>;

export const generateVideoPlanOutputSchema = z.object({
  title: z.string().min(1).max(120),
  hook: z.string().min(1).max(220),
  voiceoverScript: z.string().max(4000).optional(),
  cta: z.string().max(220),
  scenes: z.array(planSceneSchema).min(1),
  musicMoodSuggestion: z.string().max(200).optional(),
  warnings: z.array(z.string().max(300)).default([]),
});
export type GenerateVideoPlanOutput = z.infer<typeof generateVideoPlanOutputSchema>;

export const hookInputSchema = z.object({
  theme: z.string().min(1).max(500),
  tone: z.string().max(200).optional(),
  language: z.string().min(2).max(10).default("pt-BR"),
});
export type HookInput = z.infer<typeof hookInputSchema>;

export const hookOutputSchema = z.object({
  options: z.array(z.string().min(1).max(220)).min(1).max(5),
});
export type HookOutput = z.infer<typeof hookOutputSchema>;

export const captionInputSchema = z.object({
  voiceoverScript: z.string().min(1).max(4000),
  language: z.string().min(2).max(10).default("pt-BR"),
  targetDurationMs: z.number().int().positive(),
});
export type CaptionInput = z.infer<typeof captionInputSchema>;

export const captionSegmentSchema = z.object({
  text: z.string().min(1).max(220),
  startMs: z.number().int().nonnegative(),
  endMs: z.number().int().nonnegative(),
});

export const captionOutputSchema = z.object({
  segments: z.array(captionSegmentSchema).min(1),
});
export type CaptionOutput = z.infer<typeof captionOutputSchema>;

/**
 * Contract every AI provider (OpenAI, Anthropic, Perplexity, DeepSeek, ...)
 * must implement. Providers never return raw FFmpeg commands or timeline
 * JSON directly — the backend maps their structured output onto a
 * VideoTimeline and re-validates it with the timeline schema before it can
 * be saved or rendered.
 */
export interface AiProvider {
  generateVideoPlan(input: GenerateVideoPlanInput): Promise<GenerateVideoPlanOutput>;
  generateHook(input: HookInput): Promise<HookOutput>;
  generateCaptions(input: CaptionInput): Promise<CaptionOutput>;
}
