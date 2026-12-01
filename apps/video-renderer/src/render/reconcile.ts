import { getRenderJob, appendRenderLog, type MovioSupabaseClient } from "@movio-studio/database";
import type { Job } from "bullmq";
import type { RenderJobPayload } from "@movio-studio/video-types";

const ACTIVE = ["pending", "queued", "processing", "uploading"];

/** Only reconcile a terminal BullMQ failure, never guess that a slow job is dead. */
export function shouldReconcileFailure(state: { status: string; updated_at: string }, finishedOn?: number): boolean {
  return ACTIVE.includes(state.status) && typeof finishedOn === "number" && finishedOn >= Date.parse(state.updated_at);
}

export async function reconcileJobFailure(client: MovioSupabaseClient, job: Job<RenderJobPayload>): Promise<void> {
  if (await job.getState() !== "failed") return;
  const row = await getRenderJob(client, job.data.renderJobId);
  if (!shouldReconcileFailure(row, job.finishedOn)) return;
  const { data, error } = await client.from("video_render_jobs").update({
    status: "failed", finished_at: new Date().toISOString(),
    error_code: "worker_failed", error_message: "O worker encerrou o job sem concluir a renderização.",
  }).eq("id", row.id).eq("updated_at", row.updated_at).eq("status", row.status).select("id").maybeSingle();
  if (error) throw new Error("Failed to reconcile terminal job.");
  if (data) await appendRenderLog(client, { render_job_id: row.id, level: "error", event: "worker_failed", message: "Falha final confirmada pela fila.", details: {} });
}
