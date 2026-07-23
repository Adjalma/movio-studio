import type { MovioSupabaseClient } from "../client.js";
import { unwrap } from "../errors.js";
import type { Tables, TablesInsert } from "../types/database.types.js";

export type VideoTimelineRow = Tables<"video_timelines">;

export async function getTimelineById(
  client: MovioSupabaseClient,
  timelineId: string,
): Promise<VideoTimelineRow> {
  const result = await client.from("video_timelines").select("*").eq("id", timelineId).single();
  return unwrap("getTimelineById", result);
}

export async function getLatestTimeline(
  client: MovioSupabaseClient,
  projectId: string,
): Promise<VideoTimelineRow | null> {
  const result = await client
    .from("video_timelines")
    .select("*")
    .eq("project_id", projectId)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (result.error) {
    throw new Error(`getLatestTimeline failed: ${result.error.message}`);
  }
  return result.data;
}

/**
 * Timelines are append-only (see RLS: no update/delete policy on
 * video_timelines). Saving an edit always inserts the next version and
 * mirrors it onto video_projects.current_timeline/timeline_version for
 * cheap reads elsewhere (dashboard, render kickoff).
 */
export async function createTimelineVersion(
  client: MovioSupabaseClient,
  input: Omit<TablesInsert<"video_timelines">, "version">,
): Promise<VideoTimelineRow> {
  const latest = await getLatestTimeline(client, input.project_id);
  const nextVersion = (latest?.version ?? 0) + 1;

  const result = await client
    .from("video_timelines")
    .insert({ ...input, version: nextVersion })
    .select("*")
    .single();

  const row = unwrap("createTimelineVersion", result);

  await client
    .from("video_projects")
    .update({ current_timeline: row.timeline, timeline_version: row.version })
    .eq("id", input.project_id);

  return row;
}
