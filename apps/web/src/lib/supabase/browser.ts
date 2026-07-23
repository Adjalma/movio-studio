"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@movio-studio/database";
import { clientEnv } from "@/env.client";

/** Anon-key client for Client Components. Session lives in cookies, kept in sync by the middleware. */
export function createSupabaseBrowserClient() {
  return createBrowserClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
