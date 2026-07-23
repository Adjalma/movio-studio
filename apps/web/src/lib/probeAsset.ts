import "server-only";
import { serverEnv } from "@/env.server";

export interface ProbeResult {
  durationMs: number | null;
  width: number | null;
  height: number | null;
  fps: number | null;
  videoCodec: string | null;
  audioCodec: string | null;
  hasAudio: boolean;
  fileSizeBytes: number | null;
}

/**
 * Calls the worker's internal ffprobe endpoint. apps/web never runs ffmpeg
 * itself (see docs/architecture.md). Degrades to `null` — not a thrown
 * error — when the worker isn't reachable or the secret isn't configured,
 * so asset registration in Fase 2 doesn't hard-depend on the worker being
 * up; the asset is still saved, just without technical metadata yet.
 */
/** Rewrites a signed URL's origin for the worker's network view — see SUPABASE_URL_INTERNAL. */
function toWorkerReachableUrl(signedUrl: string): string {
  if (!serverEnv.SUPABASE_URL_INTERNAL) return signedUrl;
  const workerBase = new URL(serverEnv.SUPABASE_URL_INTERNAL);
  const rewritten = new URL(signedUrl);
  rewritten.protocol = workerBase.protocol;
  rewritten.host = workerBase.host;
  return rewritten.toString();
}

export async function probeAssetViaWorker(signedReadUrl: string): Promise<ProbeResult | null> {
  if (!serverEnv.INTERNAL_API_SECRET) {
    console.warn("[probeAsset] INTERNAL_API_SECRET not configured — skipping ffprobe metadata.");
    return null;
  }

  try {
    const response = await fetch(`${serverEnv.WORKER_INTERNAL_URL}/internal/probe-asset`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Internal-Secret": serverEnv.INTERNAL_API_SECRET,
      },
      body: JSON.stringify({ url: toWorkerReachableUrl(signedReadUrl) }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      console.warn(`[probeAsset] worker responded ${response.status}`);
      return null;
    }
    return (await response.json()) as ProbeResult;
  } catch (error) {
    console.warn("[probeAsset] worker unreachable:", error instanceof Error ? error.message : error);
    return null;
  }
}
