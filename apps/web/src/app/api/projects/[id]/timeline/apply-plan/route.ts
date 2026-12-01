import { buildTimelineFromPlan, generateVideoPlanOutputSchema } from "@movio-studio/ai";
import { createTimelineVersion, getProject, getTemplateByKey, listProjectAssets, listWorkspaceMembers, type Json } from "@movio-studio/database";
import { templateBlueprintSchema, templateKeySchema } from "@movio-studio/video-types";
import { ApiError, ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const POST = withApiRoute<{ params: Promise<{ id: string }> }>(async (request, context) => {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();
  const project = await getProject(supabase, id);
  const member = (await listWorkspaceMembers(supabase, project.workspace_id)).find((m) => m.user_id === user.id);
  if (!member || !["owner", "admin", "editor"].includes(member.role)) throw ApiErrors.forbidden();
  const plan = generateVideoPlanOutputSchema.parse(await request.json());
  if (!project.template_key) throw new ApiError(400, "no_template", "Escolha um template.");
  const templateKey = templateKeySchema.parse(project.template_key);
  const [template, assets] = await Promise.all([getTemplateByKey(supabase, templateKey), listProjectAssets(supabase, id)]);
  let timeline;
  try {
    timeline = buildTimelineFromPlan({
      plan, templateKey, blueprint: templateBlueprintSchema.parse(template.default_timeline),
      visualAssets: assets.filter((a) => a.kind === "video" || a.kind === "image").map((a) => ({ id: a.id, kind: a.kind as "video" | "image" })),
      voiceoverAssetId: assets.find((a) => a.kind === "voiceover")?.id,
      musicAssetId: assets.find((a) => a.kind === "music")?.id,
    });
  } catch {
    throw new ApiError(400, "invalid_plan", "O roteiro contém cenas, mídias ou durações incompatíveis com o projeto.");
  }
  const row = await createTimelineVersion(supabase, { project_id: id, timeline: timeline as unknown as Json, created_by: user.id, source: "ai" });
  return jsonOk({ timeline: row }, { status: 201 });
});
