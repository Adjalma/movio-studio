import "server-only";
import { createSupabaseServiceRoleClient } from "@movio-studio/database";
import { serverEnv } from "@/env.server";

/**
 * Full-access client that bypasses RLS. Restricted to trusted server-only
 * code paths (e.g. issuing signed upload URLs, admin routes) — never import
 * this from a Client Component.
 */
export function createSupabaseAdminClient() {
  return createSupabaseServiceRoleClient({
    url: serverEnv.SUPABASE_URL,
    serviceRoleKey: serverEnv.SUPABASE_SERVICE_ROLE_KEY,
  });
}
