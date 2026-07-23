import { NextResponse } from "next/server";

/**
 * Liveness probe: the Next.js process is up and can answer requests. Does
 * not touch Supabase, Redis, or any other dependency — see
 * /api/health/ready for that.
 */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "web",
    timestamp: new Date().toISOString(),
  });
}
