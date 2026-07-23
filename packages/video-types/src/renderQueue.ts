import { z } from "zod";

/** Single BullMQ queue for the MVP — one job type, one concurrency knob (RENDERER_CONCURRENCY). */
export const RENDER_QUEUE_NAME = "video-render";

export const renderJobPayloadSchema = z.object({
  renderJobId: z.string().uuid(),
});
export type RenderJobPayload = z.infer<typeof renderJobPayloadSchema>;

export const RENDER_PROGRESS_STEPS = {
  preparing: 5,
  validating: 15,
  rendering_start: 25,
  rendering_end: 85,
  thumbnail: 90,
  uploading: 95,
  completed: 100,
} as const;
