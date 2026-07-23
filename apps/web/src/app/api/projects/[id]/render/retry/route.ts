import { randomUUID } from "node:crypto";
import { createRenderJob, getLatestRenderJobForProject, getProject } from "@movio-studio/database";
import { ApiError, ApiErrors, jsonOk, withApiRoute } from "@/lib/api-response";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { enqueueRenderJob } from "@/lib/queue";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export const POST = withApiRoute<RouteContext>(async (_request, context) => {
  const { id: projectId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw ApiErrors.unauthorized();

  const project = await getProject(supabase, projectId);
  const lastJob = await getLatestRenderJobForProject(supabase, projectId);
  if (!lastJob || lastJob.status !== "failed") {
    throw new ApiError(400, "not_retryable", "Só é possível repetir um render que falhou.");
  }

  const idempotencyKey = `${projectId}:retry:${randomUUID()}`;

  const renderJob = await createRenderJob(supabase, {
    id: randomUUID(),
    workspace_id: project.workspace_id,
    project_id: projectId,
    timeline_id: lastJob.timeline_id,
    status: "queued",
    idempotency_key: idempotencyKey,
  });

  await enqueueRenderJob({ renderJobId: renderJob.id });

  return jsonOk({ renderJob }, { status: 201 });
});
