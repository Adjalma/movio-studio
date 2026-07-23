import { getLatestRenderJobForProject, requestRenderJobCancellation } from "@movio-studio/database";
import { ApiError, ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const CANCELLABLE_STATUSES = new Set(["pending", "queued", "processing", "retrying"]);

/**
 * Cooperative cancellation: sets cancel_requested_at. The worker checks it
 * before starting and polls it during the render (see
 * apps/video-renderer/src/render/renderPipeline.ts) — cancellation isn't
 * instantaneous, but it's real, not a no-op UI affordance.
 */
export const POST = withApiRoute<RouteContext>(async (_request, context) => {
  const { id: projectId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const job = await getLatestRenderJobForProject(supabase, projectId);
  if (!job || !CANCELLABLE_STATUSES.has(job.status)) {
    throw new ApiError(400, "not_cancellable", "Não há render em andamento para cancelar.");
  }

  const updated = await requestRenderJobCancellation(supabase, job.id);
  return jsonOk({ renderJob: updated });
});
