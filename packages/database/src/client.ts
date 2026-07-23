import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types/database.types.js";

export type MovioSupabaseClient = SupabaseClient<Database>;

/**
 * Full-access client authenticated with the Supabase service role key.
 *
 * This bypasses Row Level Security. It must only ever run in trusted
 * server-side contexts (the video-renderer worker, or Next.js route
 * handlers/server actions) and the key must never reach the browser bundle.
 */
export function createSupabaseServiceRoleClient(config: {
  url: string;
  serviceRoleKey: string;
}): MovioSupabaseClient {
  return createClient<Database>(config.url, config.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Anon-key client with no session persistence. Useful for scripts, tests,
 * or any context that isn't a browser and doesn't need cookie-based auth
 * (the Next.js app builds its own SSR-aware client via @supabase/ssr).
 */
export function createSupabaseAnonClient(config: {
  url: string;
  anonKey: string;
}): MovioSupabaseClient {
  return createClient<Database>(config.url, config.anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export type { Database, Json } from "./types/database.types.js";
