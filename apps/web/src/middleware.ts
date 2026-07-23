import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { Database } from "@movio-studio/database";

const supabaseConfigSchema = z.object({
  url: z.string().url(),
  anonKey: z.string().min(1),
});

const PROTECTED_PREFIXES = ["/dashboard", "/projects", "/settings", "/templates", "/admin"];
const AUTH_PREFIXES = ["/login", "/signup"];

let warnedAboutMissingConfig = false;

/**
 * Refreshes the Supabase auth session cookie on every request, then applies
 * route-level authorization: signed-out users get bounced from protected
 * routes to /login, signed-in users get bounced away from /login|/signup to
 * /dashboard.
 *
 * Uses a local safeParse (not the throwing env.client singleton) so a
 * project that hasn't configured Supabase yet still boots — every request
 * would otherwise 500 out of the box before Supabase is wired up.
 */
export async function middleware(request: NextRequest) {
  const response = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;

  const config = supabaseConfigSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });

  if (!config.success) {
    if (!warnedAboutMissingConfig) {
      console.warn(
        "[middleware] NEXT_PUBLIC_SUPABASE_URL/ANON_KEY not configured — skipping session refresh.",
      );
      warnedAboutMissingConfig = true;
    }
    return response;
  }

  const supabase = createServerClient<Database>(config.data.url, config.data.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtected = PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
  const isAuthPage = AUTH_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (!user && isProtected) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (user && isAuthPage) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/dashboard";
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)"],
};
