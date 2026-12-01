import { buildTimelineFromTemplate, videoTimelineSchema, type TemplateBlueprint, type TemplateKey, type VideoTimeline, type VisualAssetRef } from "@movio-studio/video-types";
import { generateVideoPlanOutputSchema, type GenerateVideoPlanOutput } from "./videoPlan.js";

/** Convert a reviewed plan into a valid, editable timeline using only project-owned visual assets. */
export function buildTimelineFromPlan(params: {
  plan: GenerateVideoPlanOutput;
  templateKey: TemplateKey;
  blueprint: TemplateBlueprint;
  visualAssets: VisualAssetRef[];
  voiceoverAssetId?: string;
  musicAssetId?: string;
}): VideoTimeline {
  const plan = generateVideoPlanOutputSchema.parse(params.plan);
  if (plan.scenes.length > 30) throw new Error("Plano com mais de 30 cenas.");
  const byId = new Map(params.visualAssets.map((asset) => [asset.id, asset]));
  const selected = plan.scenes.map((scene) => {
    const asset = byId.get(scene.assetId);
    if (!asset) throw new Error("O roteiro referencia mídia que não pertence ao projeto.");
    return asset;
  });
  const timeline = buildTimelineFromTemplate({
    templateKey: params.templateKey, blueprint: params.blueprint, visualAssets: selected,
    voiceoverAssetId: params.voiceoverAssetId, musicAssetId: params.musicAssetId,
  });
  let cursor = 0;
  const scenes = timeline.scenes.map((scene, index) => {
    const suggested = plan.scenes[index]!;
    const startMs = cursor;
    cursor += suggested.durationMs;
    return {
      ...scene, startMs, durationMs: suggested.durationMs,
      effect: suggested.suggestedEffect ?? scene.effect,
      ...(suggested.onScreenText ? { caption: {
        text: suggested.onScreenText, style: scene.caption?.style ?? "default",
        position: scene.caption?.position ?? "bottom", startMs: 0, endMs: suggested.durationMs,
      } } : { caption: undefined }),
    };
  });
  return videoTimelineSchema.parse({ ...timeline, canvas: { ...timeline.canvas, durationMs: cursor }, scenes });
}
