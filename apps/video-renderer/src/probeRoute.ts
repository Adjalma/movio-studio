import type { IncomingMessage, ServerResponse } from "node:http";
import { z } from "zod";
import { probeMedia, ProcessExecutionError } from "@movio-studio/video-processing";
import type { Logger } from "./logger.js";

const probeRequestSchema = z.object({
  url: z.string().url(),
});

function readJsonBody(req: IncomingMessage, maxBytes = 10_000): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];

    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("request body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new Error("invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

/**
 * Internal, server-to-server endpoint: apps/web calls this after a client
 * finishes uploading an asset, passing a short-lived signed *download* URL
 * for the object it just wrote. ffprobe reads directly from that URL — no
 * file is downloaded to disk here, this is metadata extraction only (the
 * full download-and-process pipeline is Fase 4).
 *
 * apps/web never runs ffprobe itself (see docs/architecture.md — "web nunca
 * processa mídia"); this endpoint is the "endpoint seguro" option the
 * master doc calls out as an alternative to doing it inline in the worker's
 * render pipeline.
 */
export async function handleProbeAssetRoute(
  req: IncomingMessage,
  res: ServerResponse,
  params: { internalApiSecret: string; logger: Logger },
): Promise<void> {
  const { internalApiSecret, logger } = params;

  const providedSecret = req.headers["x-internal-secret"];
  if (providedSecret !== internalApiSecret) {
    res.writeHead(401, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "unauthorized" }));
    return;
  }

  let body: unknown;
  try {
    body = await readJsonBody(req);
  } catch {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "invalid_body" }));
    return;
  }

  const parsed = probeRequestSchema.safeParse(body);
  if (!parsed.success) {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "invalid_body", issues: parsed.error.issues }));
    return;
  }

  try {
    const metadata = await probeMedia(parsed.data.url);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(metadata));
  } catch (error) {
    const message = error instanceof ProcessExecutionError ? error.message : "probe_failed";
    logger.warn({ err: error }, "ffprobe failed for asset");
    res.writeHead(502, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "probe_failed", message }));
  }
}
