import type { MovioSupabaseClient } from "../client.js";
import { unwrap } from "../errors.js";
import type { Tables, TablesInsert } from "../types/database.types.js";

export type Workspace = Tables<"workspaces">;
export type WorkspaceMember = Tables<"workspace_members">;

/**
 * Workspaces the current session's user belongs to. Relies entirely on RLS
 * (workspaces_select policy) to scope the result — no explicit user filter
 * needed, and none would be trustworthy client-side anyway.
 */
export async function listMyWorkspaces(client: MovioSupabaseClient): Promise<Workspace[]> {
  const result = await client.from("workspaces").select("*").order("created_at", { ascending: true });
  return unwrap("listMyWorkspaces", result);
}

export async function getWorkspace(
  client: MovioSupabaseClient,
  workspaceId: string,
): Promise<Workspace> {
  const result = await client.from("workspaces").select("*").eq("id", workspaceId).single();
  return unwrap("getWorkspace", result);
}

export async function createWorkspace(
  client: MovioSupabaseClient,
  input: TablesInsert<"workspaces">,
): Promise<Workspace> {
  const result = await client.from("workspaces").insert(input).select("*").single();
  return unwrap("createWorkspace", result);
}

export async function listWorkspaceMembers(
  client: MovioSupabaseClient,
  workspaceId: string,
): Promise<WorkspaceMember[]> {
  const result = await client
    .from("workspace_members")
    .select("*")
    .eq("workspace_id", workspaceId);
  return unwrap("listWorkspaceMembers", result);
}
