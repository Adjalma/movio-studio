import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@movio-studio/database";
import { clientEnv } from "@/env.client";

/**
 * Anon-key client for Server Components/Actions/Route Handlers, bound to
 * the request's cookies. Respects RLS as the signed-in user — never use
 * this for privileged operations, see lib/supabase/admin.ts for that.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Components can't write cookies; the session is refreshed
            // by middleware on the next request instead.
          }
        },
      },
    },
  );
}
