import type { MovioSupabaseClient } from "../client.js";
import { unwrap } from "../errors.js";
import type { Tables, TablesInsert, TablesUpdate } from "../types/database.types.js";

export type VideoRenderJob = Tables<"video_render_jobs">;
export type VideoRenderLog = Tables<"video_render_logs">;

const ACTIVE_STATUSES = ["pending", "queued", "processing", "uploading", "retrying"] as const;

/** Used for idempotency: a job already in flight for this exact timeline version. */
export async function findActiveRenderJob(
  client: MovioSupabaseClient,
  idempotencyKey: string,
): Promise<VideoRenderJob | null> {
  const result = await client
    .from("video_render_jobs")
    .select("*")
    .eq("idempotency_key", idempotencyKey)
    .in("status", ACTIVE_STATUSES)
    .maybeSingle();

  if (result.error) {
    throw new Error(`findActiveRenderJob failed: ${result.error.message}`);
  }
  return result.data;
}

export async function createRenderJob(
  client: MovioSupabaseClient,
  input: TablesInsert<"video_render_jobs">,
): Promise<VideoRenderJob> {
  const result = await client.from("video_render_jobs").insert(input).select("*").single();
  return unwrap("createRenderJob", result);
}

export async function getRenderJob(client: MovioSupabaseClient, jobId: string): Promise<VideoRenderJob> {
  const result = await client.from("video_render_jobs").select("*").eq("id", jobId).single();
  return unwrap("getRenderJob", result);
}

export async function getLatestRenderJobForProject(
  client: MovioSupabaseClient,
  projectId: string,
): Promise<VideoRenderJob | null> {
  const result = await client
    .from("video_render_jobs")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (result.error) {
    throw new Error(`getLatestRenderJobForProject failed: ${result.error.message}`);
  }
  return result.data;
}

export async function updateRenderJob(
  client: MovioSupabaseClient,
  jobId: string,
  patch: TablesUpdate<"video_render_jobs">,
): Promise<VideoRenderJob> {
  const result = await client
    .from("video_render_jobs")
    .update(patch)
    .eq("id", jobId)
    .select("*")
    .single();
  return unwrap("updateRenderJob", result);
}

export async function requestRenderJobCancellation(
  client: MovioSupabaseClient,
  jobId: string,
): Promise<VideoRenderJob> {
  return updateRenderJob(client, jobId, { cancel_requested_at: new Date().toISOString() });
}

export async function appendRenderLog(
  client: MovioSupabaseClient,
  input: TablesInsert<"video_render_logs">,
): Promise<void> {
  const result = await client.from("video_render_logs").insert(input);
  if (result.error) {
    // Logging must never take down the render pipeline itself.
    console.error("appendRenderLog failed:", result.error.message);
  }
}

export async function listRenderLogs(
  client: MovioSupabaseClient,
  jobId: string,
): Promise<VideoRenderLog[]> {
  const result = await client
    .from("video_render_logs")
    .select("*")
    .eq("render_job_id", jobId)
    .order("created_at", { ascending: true });
  return unwrap("listRenderLogs", result);
}

/** Workspace-scoped overview; uses the session client and its RLS policies. */
export async function listWorkspaceRenderJobs(client: MovioSupabaseClient, workspaceId: string): Promise<VideoRenderJob[]> {
  const result = await client.from("video_render_jobs").select("*")
    .eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(100);
  return unwrap("listWorkspaceRenderJobs", result);
}
