import type { MovioSupabaseClient } from "../client.js";
import { unwrap } from "../errors.js";
import type { Tables, TablesInsert, TablesUpdate } from "../types/database.types.js";

export type VideoProject = Tables<"video_projects">;

export interface ListProjectsFilter {
  status?: VideoProject["status"];
  search?: string;
  limit?: number;
  offset?: number;
}

/** Excludes soft-deleted rows — deleted_at filtering is application-level, not RLS. */
export async function listProjects(
  client: MovioSupabaseClient,
  workspaceId: string,
  filter: ListProjectsFilter = {},
): Promise<VideoProject[]> {
  let query = client
    .from("video_projects")
    .select("*")
    .eq("workspace_id", workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (filter.status) {
    query = query.eq("status", filter.status);
  }
  if (filter.search) {
    query = query.ilike("title", `%${filter.search}%`);
  }
  if (filter.limit) {
    const from = filter.offset ?? 0;
    query = query.range(from, from + filter.limit - 1);
  }

  const result = await query;
  return unwrap("listProjects", result);
}

export async function getProject(
  client: MovioSupabaseClient,
  projectId: string,
): Promise<VideoProject> {
  const result = await client
    .from("video_projects")
    .select("*")
    .eq("id", projectId)
    .is("deleted_at", null)
    .single();
  return unwrap("getProject", result);
}

export async function createProject(
  client: MovioSupabaseClient,
  input: TablesInsert<"video_projects">,
): Promise<VideoProject> {
  const result = await client.from("video_projects").insert(input).select("*").single();
  return unwrap("createProject", result);
}

export async function updateProject(
  client: MovioSupabaseClient,
  projectId: string,
  patch: TablesUpdate<"video_projects">,
): Promise<VideoProject> {
  const result = await client
    .from("video_projects")
    .update(patch)
    .eq("id", projectId)
    .select("*")
    .single();
  return unwrap("updateProject", result);
}

/** Soft delete: sets deleted_at instead of removing the row (assets/renders reference it). */
export async function softDeleteProject(
  client: MovioSupabaseClient,
  projectId: string,
): Promise<VideoProject> {
  return updateProject(client, projectId, { deleted_at: new Date().toISOString() });
}

export async function duplicateProject(
  client: MovioSupabaseClient,
  projectId: string,
  createdBy: string,
): Promise<VideoProject> {
  const source = await getProject(client, projectId);

  return createProject(client, {
    workspace_id: source.workspace_id,
    created_by: createdBy,
    title: `${source.title} (cópia)`,
    description: source.description,
    objective: source.objective,
    target_audience: source.target_audience,
    tone: source.tone,
    language: source.language,
    cta: source.cta,
    target_duration_seconds: source.target_duration_seconds,
    template_key: source.template_key,
    current_timeline: source.current_timeline,
  });
}
