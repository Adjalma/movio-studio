import type { MovioSupabaseClient } from "../client.js";
import { unwrap } from "../errors.js";
import type { Tables, TablesInsert, TablesUpdate } from "../types/database.types.js";

export type VideoAsset = Tables<"video_assets">;

export const MAX_ASSETS_PER_PROJECT = 30;

export async function countProjectAssets(
  client: MovioSupabaseClient,
  projectId: string,
): Promise<number> {
  const result = await client
    .from("video_assets")
    .select("id", { count: "exact", head: true })
    .eq("project_id", projectId)
    .is("deleted_at", null);

  if (result.error) {
    throw new Error(`countProjectAssets failed: ${result.error.message}`);
  }
  return result.count ?? 0;
}

export async function listProjectAssets(
  client: MovioSupabaseClient,
  projectId: string,
): Promise<VideoAsset[]> {
  const result = await client
    .from("video_assets")
    .select("*")
    .eq("project_id", projectId)
    .is("deleted_at", null)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  return unwrap("listProjectAssets", result);
}

export async function getAsset(client: MovioSupabaseClient, assetId: string): Promise<VideoAsset> {
  const result = await client
    .from("video_assets")
    .select("*")
    .eq("id", assetId)
    .is("deleted_at", null)
    .single();
  return unwrap("getAsset", result);
}

export async function createAsset(
  client: MovioSupabaseClient,
  input: TablesInsert<"video_assets">,
): Promise<VideoAsset> {
  const result = await client.from("video_assets").insert(input).select("*").single();
  return unwrap("createAsset", result);
}

export async function updateAsset(
  client: MovioSupabaseClient,
  assetId: string,
  patch: TablesUpdate<"video_assets">,
): Promise<VideoAsset> {
  const result = await client
    .from("video_assets")
    .update(patch)
    .eq("id", assetId)
    .select("*")
    .single();
  return unwrap("updateAsset", result);
}

export async function softDeleteAsset(client: MovioSupabaseClient, assetId: string): Promise<VideoAsset> {
  return updateAsset(client, assetId, { deleted_at: new Date().toISOString() });
}

export async function reorderAssets(
  client: MovioSupabaseClient,
  projectId: string,
  orderedAssetIds: string[],
): Promise<void> {
  await Promise.all(
    orderedAssetIds.map((assetId, index) =>
      client
        .from("video_assets")
        .update({ sort_order: index })
        .eq("id", assetId)
        .eq("project_id", projectId),
    ),
  );
}
