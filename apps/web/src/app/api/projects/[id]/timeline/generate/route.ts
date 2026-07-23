import {
  createTimelineVersion,
  getProject,
  getTemplateByKey,
  listProjectAssets,
  type Json,
} from "@movio-studio/database";
import { buildTimelineFromTemplate, templateBlueprintSchema, templateKeySchema } from "@movio-studio/video-types";
import { ApiError, ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Scaffolds a first-draft timeline from the project's template + uploaded
 * assets (see packages/video-types#buildTimelineFromTemplate). Always
 * produces a full new version — running it twice doesn't lose anything,
 * it just adds another version the user can compare/revert between.
 */
export const POST = withApiRoute<RouteContext>(async (_request, context) => {
  const { id: projectId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const project = await getProject(supabase, projectId);
  if (!project.template_key) {
    throw new ApiError(400, "no_template", "Escolha um template antes de gerar a timeline.");
  }

  const templateKey = templateKeySchema.parse(project.template_key);
  const template = await getTemplateByKey(supabase, templateKey);
  const blueprint = templateBlueprintSchema.parse(template.default_timeline);

  const assets = await listProjectAssets(supabase, projectId);
  const visualAssets = assets
    .filter((asset) => asset.kind === "video" || asset.kind === "image")
    .map((asset) => ({ id: asset.id, kind: asset.kind as "video" | "image" }));
  const musicAsset = assets.find((asset) => asset.kind === "music");
  const voiceoverAsset = assets.find((asset) => asset.kind === "voiceover");

  if (visualAssets.length === 0) {
    throw new ApiError(400, "no_assets", "Envie ao menos uma foto ou vídeo antes de gerar a timeline.");
  }

  let timeline;
  try {
    timeline = buildTimelineFromTemplate({
      templateKey,
      blueprint,
      visualAssets,
      ...(musicAsset ? { musicAssetId: musicAsset.id } : {}),
      ...(voiceoverAsset ? { voiceoverAssetId: voiceoverAsset.id } : {}),
    });
  } catch (error) {
    throw new ApiError(
      400,
      "timeline_generation_failed",
      error instanceof Error ? error.message : "Não foi possível gerar a timeline.",
    );
  }

  const row = await createTimelineVersion(supabase, {
    project_id: projectId,
    timeline: timeline as unknown as Json,
    created_by: user.id,
    source: "template",
  });

  return jsonOk({ timeline: row }, { status: 201 });
});
