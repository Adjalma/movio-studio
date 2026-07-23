import { NextResponse } from "next/server";

const SUPABASE_PING_TIMEOUT_MS = 3000;

async function pingSupabase(supabaseUrl: string): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SUPABASE_PING_TIMEOUT_MS);

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/health`, {
      signal: controller.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Readiness probe: environment is valid AND Supabase is reachable. Env
 * validation is dynamically imported so a misconfigured/missing .env
 * produces a clean 503 instead of crashing the route module.
 */
export async function GET() {
  try {
    const { serverEnv } = await import("@/env.server");
    const supabaseReachable = await pingSupabase(serverEnv.SUPABASE_URL);

    if (!supabaseReachable) {
      return NextResponse.json(
        { status: "degraded", reason: "supabase_unreachable" },
        { status: 503 },
      );
    }

    return NextResponse.json({ status: "ok", service: "web" });
  } catch {
    return NextResponse.json(
      { status: "not_ready", reason: "invalid_environment" },
      { status: 503 },
    );
  }
}
