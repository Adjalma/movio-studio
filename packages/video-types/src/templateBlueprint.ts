import { z } from "zod";
import {
  templateKeySchema,
  videoTimelineSchema,
  type TemplateKey,
  type VideoTimeline,
} from "./timeline.schema.js";

const sceneDefaultSchema = z.object({
  durationMs: z.number().int().positive(),
  fit: z.enum(["cover", "contain", "blur-background"]),
  effect: z.enum(["none", "zoom-in", "zoom-out", "pan-left", "pan-right", "ken-burns"]).optional(),
  transitionOut: z.enum(["cut", "fade", "slide-left", "slide-up", "zoom"]).optional(),
  caption: z
    .object({
      style: z.enum(["default", "highlight", "minimal", "bold"]),
      position: z.enum(["top", "center", "bottom"]),
    })
    .optional(),
});

/**
 * Shape of `video_templates.default_timeline` — a scaffolding blueprint,
 * not a directly renderable VideoTimeline (see the seed migration comment
 * in supabase/migrations/20260720000005_video_templates_seed.sql for why).
 */
export const templateBlueprintSchema = z.object({
  canvas: z.object({
    width: z.literal(1080),
    height: z.literal(1920),
    fps: z.literal(30),
    backgroundColor: z.string(),
  }),
  audio: z.object({
    musicVolume: z.number().min(0).max(1),
    voiceoverVolume: z.number().min(0).max(1),
    originalAudioVolume: z.number().min(0).max(1),
    duckOriginalAudio: z.boolean(),
  }),
  branding: z.object({
    watermarkEnabled: z.boolean(),
  }),
  sceneDefaults: z.array(sceneDefaultSchema).min(1),
});
export type TemplateBlueprint = z.infer<typeof templateBlueprintSchema>;

export const visualAssetRefSchema = z.object({
  id: z.string().uuid(),
  kind: z.enum(["video", "image"]),
});
export type VisualAssetRef = z.infer<typeof visualAssetRefSchema>;

/**
 * Scaffolds a first-draft VideoTimeline from a template blueprint and the
 * project's uploaded visual assets (in the order the user arranged them).
 * The result always satisfies videoTimelineSchema — every field the editor
 * doesn't have real content for yet (captions) gets an honest, obviously-a-
 * placeholder value the user is expected to edit, not fabricated copy.
 */
export function buildTimelineFromTemplate(params: {
  templateKey: TemplateKey;
  blueprint: TemplateBlueprint;
  visualAssets: VisualAssetRef[];
  musicAssetId?: string;
  voiceoverAssetId?: string;
}): VideoTimeline {
  templateKeySchema.parse(params.templateKey);

  if (params.visualAssets.length === 0) {
    throw new Error("Envie ao menos uma foto ou vídeo antes de gerar a timeline.");
  }

  let cursorMs = 0;
  const scenes = params.visualAssets.map((asset, index) => {
    const sceneDefault = params.blueprint.sceneDefaults[index % params.blueprint.sceneDefaults.length]!;
    const startMs = cursorMs;
    cursorMs += sceneDefault.durationMs;

    return {
      id: `scene-${index + 1}`,
      assetId: asset.id,
      kind: asset.kind,
      startMs,
      durationMs: sceneDefault.durationMs,
      fit: sceneDefault.fit,
      position: "center" as const,
      ...(sceneDefault.effect ? { effect: sceneDefault.effect } : {}),
      ...(sceneDefault.transitionOut ? { transitionOut: sceneDefault.transitionOut } : {}),
      ...(sceneDefault.caption
        ? {
            caption: {
              text: `Texto da cena ${index + 1}`,
              style: sceneDefault.caption.style,
              position: sceneDefault.caption.position,
              startMs: 0,
              endMs: sceneDefault.durationMs,
            },
          }
        : {}),
    };
  });

  const timeline: VideoTimeline = {
    version: 1,
    canvas: { ...params.blueprint.canvas, durationMs: cursorMs },
    template: { key: params.templateKey, config: {} },
    audio: {
      ...params.blueprint.audio,
      ...(params.musicAssetId ? { musicAssetId: params.musicAssetId } : {}),
      ...(params.voiceoverAssetId ? { voiceoverAssetId: params.voiceoverAssetId } : {}),
    },
    branding: { ...params.blueprint.branding },
    scenes,
    overlays: [],
  };

  return videoTimelineSchema.parse(timeline);
}
