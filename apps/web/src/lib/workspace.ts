import "server-only";
import type { MovioSupabaseClient } from "@movio-studio/database";
import { listMyWorkspaces, type Workspace } from "@movio-studio/database";

/**
 * MVP has no workspace switcher yet — every user gets exactly one personal
 * workspace on signup (see the handle_new_user migration trigger), and
 * agencies/teams adding more workspaces is a later iteration. Until that UI
 * exists, "current workspace" is just the oldest one the session can see.
 */
export async function getCurrentWorkspace(client: MovioSupabaseClient): Promise<Workspace> {
  const workspaces = await listMyWorkspaces(client);
  const workspace = workspaces[0];

  if (!workspace) {
    throw new Error("Signed-in user has no workspace — the handle_new_user trigger should prevent this.");
  }

  return workspace;
}
