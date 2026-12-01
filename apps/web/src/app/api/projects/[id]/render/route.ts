import { randomUUID } from "node:crypto";
import { createRenderJob, findActiveRenderJob, getLatestTimeline, getProject } from "@movio-studio/database";
import { ApiError, ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { enqueueRenderJob } from "@/lib/queue";
import { enforceRateLimit } from "@/lib/rateLimit";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * Creates (or returns the already-running) render job for the project's
 * latest saved timeline version. Idempotency key is
 * `${projectId}:${timelineVersion}` — requesting a render twice for the
 * same version returns the same in-flight job instead of enqueueing a
 * duplicate (master doc: "Render duplicado é bloqueado").
 */
export const POST = withApiRoute<RouteContext>(async (_request, context) => {
  const { id: projectId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();
  await enforceRateLimit({ key: `render:${user.id}`, limit: 10, windowSeconds: 60 });

  const project = await getProject(supabase, projectId);
  const timeline = await getLatestTimeline(supabase, projectId);
  if (!timeline) {
    throw new ApiError(400, "no_timeline", "Gere ou salve uma timeline antes de renderizar.");
  }

  const idempotencyKey = `${projectId}:${timeline.version}`;
  const existing = await findActiveRenderJob(supabase, idempotencyKey);
  if (existing) {
    // A previous request may have timed out while enqueuing. The stable
    // queue job ID makes re-issuing the enqueue safe.
    if (existing.status === "queued" || existing.status === "pending") await enqueueRenderJob({ renderJobId: existing.id });
    return jsonOk({ renderJob: existing });
  }

  const renderJob = await createRenderJob(supabase, {
    id: randomUUID(),
    workspace_id: project.workspace_id,
    project_id: projectId,
    timeline_id: timeline.id,
    status: "queued",
    idempotency_key: idempotencyKey,
  });

  await enqueueRenderJob({ renderJobId: renderJob.id });

  return jsonOk({ renderJob }, { status: 201 });
});
