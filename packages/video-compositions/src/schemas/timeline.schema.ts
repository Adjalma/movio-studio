import { z } from "zod";
import { videoTimelineSchema } from "@movio-studio/video-types";

/**
 * Compositions never talk to Supabase (see master doc section 12), so the
 * worker resolves every scene/overlay/branding assetId to a local file path
 * or a short-lived signed URL *before* calling renderMedia(), and passes
 * that resolution map alongside the (already-validated) timeline.
 */
export const compositionInputPropsSchema = z.object({
  timeline: videoTimelineSchema,
  assetUrls: z.record(z.string().uuid(), z.string().min(1)),
});

export type CompositionInputProps = z.infer<typeof compositionInputPropsSchema>;
