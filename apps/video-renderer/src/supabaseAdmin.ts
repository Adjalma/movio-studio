import { createSupabaseServiceRoleClient, type MovioSupabaseClient } from "@movio-studio/database";

export function createWorkerSupabaseClient(env: { SUPABASE_URL: string; SUPABASE_SERVICE_ROLE_KEY: string }): MovioSupabaseClient {
  return createSupabaseServiceRoleClient({
    url: env.SUPABASE_URL,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
  });
}
