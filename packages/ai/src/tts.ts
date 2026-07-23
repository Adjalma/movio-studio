import { z } from "zod";

export const ttsSynthesizeInputSchema = z.object({
  text: z.string().min(1).max(4000),
  language: z.string().min(2).max(10),
  voiceId: z.string().max(120).optional(),
  speed: z.number().min(0.5).max(2).optional(),
});
export type TtsSynthesizeInput = z.infer<typeof ttsSynthesizeInputSchema>;

export const ttsSynthesizeOutputSchema = z.object({
  storagePath: z.string().min(1),
  durationMs: z.number().int().positive().optional(),
});
export type TtsSynthesizeOutput = z.infer<typeof ttsSynthesizeOutputSchema>;

/**
 * Contract every TTS provider must implement. Implementations own their own
 * API key handling and must upload the synthesized audio to Supabase
 * Storage themselves, returning only the resulting storage path — never a
 * raw audio buffer or a signed URL that could be logged.
 */
export interface TtsProvider {
  synthesize(input: TtsSynthesizeInput): Promise<TtsSynthesizeOutput>;
}
