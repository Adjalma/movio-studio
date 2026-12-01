import { createTimelineVersion, getLatestTimeline, getProject, listProjectAssets, type Json } from "@movio-studio/database";
import { videoTimelineSchema } from "@movio-studio/video-types";
import { z } from "zod";
import { ApiError, ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const saveTimelineSchema = z.object({ timeline: videoTimelineSchema });

export const GET = withApiRoute<RouteContext>(async (_request, context) => {
  const { id: projectId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const latest = await getLatestTimeline(supabase, projectId);
  return jsonOk({ timeline: latest });
});

/** Saves a new immutable timeline version (see docs/video-pipeline.md — never overwrites in place). */
export const POST = withApiRoute<RouteContext>(async (request, context) => {
  const { id: projectId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const { timeline } = saveTimelineSchema.parse(await request.json());
  await getProject(supabase, projectId);
  const assets = new Map((await listProjectAssets(supabase, projectId)).map((asset) => [asset.id, asset.kind]));
  const invalidVisual = timeline.scenes.some((scene) => assets.get(scene.assetId) !== scene.kind);
  const invalidVoice = timeline.audio.voiceoverAssetId && !["voiceover", "audio"].includes(assets.get(timeline.audio.voiceoverAssetId) ?? "");
  const invalidMusic = timeline.audio.musicAssetId && !["music", "audio"].includes(assets.get(timeline.audio.musicAssetId) ?? "");
  if (invalidVisual || invalidVoice || invalidMusic) throw new ApiError(400, "invalid_assets", "A timeline referencia mídias inválidas ou ausentes do projeto.");

  const row = await createTimelineVersion(supabase, {
    project_id: projectId,
    // videoTimelineSchema.parse() above already guarantees this is plain,
    // JSON-serializable data — the cast only works around Json's structural
    // strictness against Zod's inferred `Record<string, unknown>` config field.
    timeline: timeline as unknown as Json,
    created_by: user.id,
    source: "manual",
  });

  return jsonOk({ timeline: row }, { status: 201 });
});
