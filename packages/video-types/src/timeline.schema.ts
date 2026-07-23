import { z } from "zod";

/**
 * Canvas is fixed to vertical 1080x1920 @ 30fps for the MVP (see master doc
 * section 11 "Parâmetros padrão de exportação"). Kept as literals so an
 * invalid canvas is rejected at the schema level, not discovered at render
 * time in the worker.
 */
export const TIMELINE_CANVAS_WIDTH = 1080;
export const TIMELINE_CANVAS_HEIGHT = 1920;
export const TIMELINE_CANVAS_FPS = 30;

/** Hard ceiling on total timeline duration for the MVP: 3 minutes. */
export const MAX_TIMELINE_DURATION_MS = 3 * 60 * 1000;

/** Hard ceiling on a single on-screen text / caption string. */
export const MAX_TEXT_LENGTH = 220;

export const templateKeySchema = z.enum([
  "quick-list",
  "explainer-broll",
  "before-after",
  "social-proof",
  "product-showcase",
]);
export type TemplateKey = z.infer<typeof templateKeySchema>;

const uuidSchema = z.string().uuid();
const nonEmptyText = z.string().trim().min(1).max(MAX_TEXT_LENGTH);

const canvasSchema = z.object({
  width: z.literal(TIMELINE_CANVAS_WIDTH),
  height: z.literal(TIMELINE_CANVAS_HEIGHT),
  fps: z.literal(TIMELINE_CANVAS_FPS),
  durationMs: z.number().int().positive().max(MAX_TIMELINE_DURATION_MS),
  backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use um hex color, ex: #000000"),
});

const templateSchema = z.object({
  key: templateKeySchema,
  config: z.record(z.string(), z.unknown()),
});

const audioSchema = z
  .object({
    musicAssetId: uuidSchema.optional(),
    voiceoverAssetId: uuidSchema.optional(),
    musicVolume: z.number().min(0).max(1),
    voiceoverVolume: z.number().min(0).max(1),
    originalAudioVolume: z.number().min(0).max(1),
    duckOriginalAudio: z.boolean(),
  })
  .strict();

const brandingSchema = z
  .object({
    watermarkEnabled: z.boolean(),
    watermarkAssetId: uuidSchema.optional(),
    primaryColor: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .optional(),
    accentColor: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .optional(),
    fontFamily: z.string().max(80).optional(),
  })
  .strict();

const captionStyleSchema = z.enum(["default", "highlight", "minimal", "bold"]);
const captionPositionSchema = z.enum(["top", "center", "bottom"]);

const sceneCaptionSchema = z
  .object({
    text: nonEmptyText,
    style: captionStyleSchema,
    position: captionPositionSchema,
    startMs: z.number().int().nonnegative(),
    endMs: z.number().int().nonnegative(),
  })
  .strict()
  .refine((caption) => caption.endMs > caption.startMs, {
    message: "caption.endMs deve ser maior que caption.startMs",
    path: ["endMs"],
  });

const sceneEffectSchema = z.enum([
  "none",
  "zoom-in",
  "zoom-out",
  "pan-left",
  "pan-right",
  "ken-burns",
]);

const sceneTransitionSchema = z.enum(["cut", "fade", "slide-left", "slide-up", "zoom"]);
const sceneFitSchema = z.enum(["cover", "contain", "blur-background"]);
const scenePositionSchema = z.enum(["center", "top", "bottom", "left", "right"]);

const sceneSchema = z
  .object({
    id: z.string().min(1),
    assetId: uuidSchema,
    kind: z.enum(["video", "image"]),
    startMs: z.number().int().nonnegative(),
    durationMs: z.number().int().positive(),
    sourceTrimStartMs: z.number().int().nonnegative().optional(),
    sourceTrimEndMs: z.number().int().nonnegative().optional(),
    speed: z.number().min(0.25).max(4).optional(),
    fit: sceneFitSchema,
    position: scenePositionSchema,
    effect: sceneEffectSchema.optional(),
    transitionOut: sceneTransitionSchema.optional(),
    caption: sceneCaptionSchema.optional(),
  })
  .strict()
  .refine(
    (scene) =>
      scene.sourceTrimEndMs === undefined ||
      scene.sourceTrimStartMs === undefined ||
      scene.sourceTrimEndMs > scene.sourceTrimStartMs,
    {
      message: "sourceTrimEndMs deve ser maior que sourceTrimStartMs",
      path: ["sourceTrimEndMs"],
    },
  );

const overlaySchema = z
  .object({
    id: z.string().min(1),
    type: z.enum(["text", "progress-bar", "cta", "watermark"]),
    startMs: z.number().int().nonnegative(),
    endMs: z.number().int().nonnegative(),
    config: z.record(z.string(), z.unknown()),
  })
  .strict()
  .refine((overlay) => overlay.endMs > overlay.startMs, {
    message: "overlay.endMs deve ser maior que overlay.startMs",
    path: ["endMs"],
  });

export const videoTimelineSchema = z
  .object({
    version: z.literal(1),
    canvas: canvasSchema,
    template: templateSchema,
    audio: audioSchema,
    branding: brandingSchema,
    scenes: z.array(sceneSchema).min(1),
    overlays: z.array(overlaySchema),
  })
  .strict()
  .superRefine((timeline, ctx) => {
    // Every scene must fit inside the declared canvas duration.
    for (const [index, scene] of timeline.scenes.entries()) {
      if (scene.startMs + scene.durationMs > timeline.canvas.durationMs) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `scenes[${index}] ultrapassa a duração total do canvas`,
          path: ["scenes", index, "durationMs"],
        });
      }
    }

    // MVP: no overlapping scenes on the main track (overlays are exempt).
    const sorted = [...timeline.scenes].sort((a, b) => a.startMs - b.startMs);
    for (let i = 1; i < sorted.length; i += 1) {
      const previous = sorted[i - 1];
      const current = sorted[i];
      if (!previous || !current) continue;
      if (current.startMs < previous.startMs + previous.durationMs) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `A cena "${current.id}" se sobrepõe à cena "${previous.id}"`,
          path: ["scenes"],
        });
      }
    }

    // Referenced asset ids must be unique-checked against duplicates is not
    // required, but every scene.assetId must be non-empty (uuid already
    // enforced) — cross-checking against the project's real asset list
    // happens at the API/worker layer where the asset table is reachable.
  });

export type VideoTimeline = z.infer<typeof videoTimelineSchema>;
export type VideoTimelineScene = z.infer<typeof sceneSchema>;
export type VideoTimelineOverlay = z.infer<typeof overlaySchema>;

export function parseVideoTimeline(input: unknown): VideoTimeline {
  return videoTimelineSchema.parse(input);
}

export function safeParseVideoTimeline(input: unknown) {
  return videoTimelineSchema.safeParse(input);
}
