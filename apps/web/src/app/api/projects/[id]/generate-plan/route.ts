import { createAiGeneration, getProject, listProjectAssets, listWorkspaceMembers, type Json } from "@movio-studio/database";
import { createConfiguredAiProvider, type AiAssetSummary } from "@movio-studio/ai";
import { templateKeySchema } from "@movio-studio/video-types";
import { ApiError, ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { serverEnv } from "@/env.server";
import { enforceRateLimit } from "@/lib/rateLimit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function toOrientation(width: number | null, height: number | null): AiAssetSummary["orientation"] {
  if (!width || !height) return "unknown";
  if (width === height) return "square";
  return height > width ? "portrait" : "landscape";
}

/**
 * Generates a structured video plan (hook, script, per-scene suggestions)
 * via the configured AI provider and logs the call in ai_generations. The
 * result is never applied to the project's timeline automatically — the
 * user reviews it first (master doc: "Permitir edição humana antes do
 * render").
 */
export const POST = withApiRoute<RouteContext>(async (_request, context) => {
  const { id: projectId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();
  await enforceRateLimit({ key: `generate-plan:${user.id}`, limit: 10, windowSeconds: 60 });

  const project = await getProject(supabase, projectId);
  const member = (await listWorkspaceMembers(supabase, project.workspace_id)).find((m) => m.user_id === user.id);
  if (!member || !["owner", "admin", "editor"].includes(member.role)) throw ApiErrors.forbidden();
  if (!project.template_key || !project.objective || !project.target_duration_seconds) {
    throw new ApiError(
      400,
      "missing_project_info",
      "Preencha objetivo, duração alvo e template do projeto antes de gerar o roteiro.",
    );
  }

  const assets = await listProjectAssets(supabase, projectId);
  const assetSummaries: AiAssetSummary[] = assets
    .filter((asset) => asset.kind === "video" || asset.kind === "image" || asset.kind === "audio")
    .map((asset) => ({
      assetId: asset.id,
      kind: asset.kind as "video" | "image" | "audio",
      durationMs: asset.duration_ms,
      orientation: toOrientation(asset.width, asset.height),
    }));

  let provider;
  try {
    provider = createConfiguredAiProvider(serverEnv);
  } catch (error) {
    throw new ApiError(
      503,
      "ai_not_configured",
      error instanceof Error ? error.message : "Provider de IA não configurado.",
    );
  }

  const input = {
    theme: project.title,
    objective: project.objective,
    targetAudience: project.target_audience ?? undefined,
    tone: project.tone ?? undefined,
    language: project.language,
    cta: project.cta ?? undefined,
    targetDurationSeconds: project.target_duration_seconds,
    templateKey: templateKeySchema.parse(project.template_key),
    assets: assetSummaries,
  };

  let plan;
  try {
    plan = await provider.generateVideoPlan(input);
  } catch {
    await createAiGeneration(supabase, {
      workspace_id: project.workspace_id,
      project_id: projectId,
      provider: serverEnv.AI_PROVIDER ?? "anthropic",
      model: serverEnv.AI_MODEL ?? "unknown",
      feature: "generate_video_plan",
      input_summary: input as unknown as Json,
      status: "error",
      error_message: "Falha do provedor de IA.",
    });
    throw new ApiError(502, "ai_generation_failed", "Não foi possível gerar o roteiro. Tente novamente.");
  }

  const generation = await createAiGeneration(supabase, {
    workspace_id: project.workspace_id,
    project_id: projectId,
    provider: serverEnv.AI_PROVIDER ?? "anthropic",
    model: serverEnv.AI_MODEL ?? "unknown",
    feature: "generate_video_plan",
    input_summary: input as unknown as Json,
    output: plan as unknown as Json,
    status: "success",
  });

  return jsonOk({ plan, generationId: generation.id });
});
