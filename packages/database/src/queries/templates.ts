import type { MovioSupabaseClient } from "../client.js";
import { unwrap } from "../errors.js";
import type { Tables } from "../types/database.types.js";

export type VideoTemplate = Tables<"video_templates">;

export async function listTemplates(client: MovioSupabaseClient): Promise<VideoTemplate[]> {
  const result = await client
    .from("video_templates")
    .select("*")
    .eq("is_active", true)
    .order("name", { ascending: true });
  return unwrap("listTemplates", result);
}

export async function getTemplateByKey(
  client: MovioSupabaseClient,
  key: string,
): Promise<VideoTemplate> {
  const result = await client.from("video_templates").select("*").eq("key", key).single();
  return unwrap("getTemplateByKey", result);
}
