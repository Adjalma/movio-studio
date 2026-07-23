import { mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import {
  appendRenderLog,
  createSupabaseServiceRoleClient,
  getProject,
  getRenderJob,
  getTimelineById,
  listProjectAssets,
  STORAGE_BUCKETS,
  updateRenderJob,
  type MovioSupabaseClient,
} from "@movio-studio/database";
import { RENDER_PROGRESS_STEPS, videoTimelineSchema } from "@movio-studio/video-types";
import { makeCancelSignal, selectComposition, renderMedia, renderStill } from "@remotion/renderer";
import { TEMPLATE_COMPONENTS } from "@movio-studio/video-compositions/registry";
import type { CompositionInputProps } from "@movio-studio/video-compositions/schemas";
import type { Logger } from "../logger.js";
import { getBundleLocation } from "./bundleCompositions.js";
import { classifyError, RenderCancelledEarlyError } from "./classifyError.js";

const ASSET_URL_TTL_SECONDS = 3600;
const CANCEL_POLL_INTERVAL_MS = 2000;

export interface RenderPipelineDeps {
  supabase: MovioSupabaseClient;
  logger: Logger;
  tempDir: string;
  renderTimeoutMs: number;
}

export async function processRenderJob(renderJobId: string, deps: RenderPipelineDeps): Promise<void> {
  const { supabase, logger } = deps;
  const jobDir = path.join(deps.tempDir, renderJobId);
  const log = logger.child({ renderJobId });

  const job = await getRenderJob(supabase, renderJobId);

  if (job.cancel_requested_at) {
    await markCancelled(supabase, renderJobId, log);
    return;
  }

  await mkdir(jobDir, { recursive: true });

  try {
    await updateRenderJob(supabase, renderJobId, {
      status: "processing",
      progress: RENDER_PROGRESS_STEPS.preparing,
      started_at: new Date().toISOString(),
      attempt: job.attempt + 1,
    });
    await logEvent(supabase, renderJobId, "info", "processing_started", "Iniciando renderização.");

    const project = await getProject(supabase, job.project_id);
    const timelineRow = await getTimelineById(supabase, job.timeline_id);
    const timeline = videoTimelineSchema.parse(timelineRow.timeline);

    await updateRenderJob(supabase, renderJobId, { progress: RENDER_PROGRESS_STEPS.validating });

    const assets = await listProjectAssets(supabase, job.project_id);
    const assetUrls = await buildAssetUrlMap(supabase, assets);

    assertCancelPoint(job.cancel_requested_at);

    const Composition = TEMPLATE_COMPONENTS[timeline.template.key];
    if (!Composition) {
      throw new Error(`No composition registered for template "${timeline.template.key}"`);
    }

    const inputProps: CompositionInputProps = { timeline, assetUrls };
    const bundleLocation = await getBundleLocation(logger);

    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: timeline.template.key,
      inputProps,
    });

    await updateRenderJob(supabase, renderJobId, { progress: RENDER_PROGRESS_STEPS.rendering_start });
    await logEvent(supabase, renderJobId, "info", "rendering", "Renderizando composição.");

    const { cancelSignal, cancel } = makeCancelSignal();
    let cancelled = false;
    const cancelPoll = setInterval(() => {
      pollCancellation(supabase, renderJobId, () => {
        cancelled = true;
        cancel();
      }, cancelled, log);
    }, CANCEL_POLL_INTERVAL_MS);

    const outputVideoPath = path.join(jobDir, "video.mp4");

    try {
      await renderMedia({
        composition,
        serveUrl: bundleLocation,
        codec: "h264",
        outputLocation: outputVideoPath,
        inputProps,
        cancelSignal,
        timeoutInMilliseconds: deps.renderTimeoutMs,
        onProgress: ({ progress }) => {
          const pct = Math.round(
            RENDER_PROGRESS_STEPS.rendering_start +
              progress * (RENDER_PROGRESS_STEPS.rendering_end - RENDER_PROGRESS_STEPS.rendering_start),
          );
          void updateRenderJob(supabase, renderJobId, { progress: pct });
        },
      });
    } finally {
      clearInterval(cancelPoll);
    }

    await assertOutputValid(outputVideoPath);

    await updateRenderJob(supabase, renderJobId, { progress: RENDER_PROGRESS_STEPS.thumbnail });
    const outputThumbnailPath = path.join(jobDir, "thumbnail.jpg");
    await renderStill({
      composition,
      serveUrl: bundleLocation,
      output: outputThumbnailPath,
      inputProps,
      frame: 0,
      imageFormat: "jpeg",
    });

    await updateRenderJob(supabase, renderJobId, {
      status: "uploading",
      progress: RENDER_PROGRESS_STEPS.uploading,
    });
    await logEvent(supabase, renderJobId, "info", "uploading", "Enviando arquivos finais.");

    const { videoPath, thumbnailPath } = await uploadRenderOutputs({
      supabase,
      workspaceId: job.workspace_id,
      projectId: job.project_id,
      renderJobId,
      outputVideoPath,
      outputThumbnailPath,
    });

    await updateRenderJob(supabase, renderJobId, {
      status: "completed",
      progress: RENDER_PROGRESS_STEPS.completed,
      finished_at: new Date().toISOString(),
      output_storage_path: videoPath,
      thumbnail_storage_path: thumbnailPath,
    });
    await supabase
      .from("video_projects")
      .update({
        status: "completed",
        render_path: videoPath,
        thumbnail_path: thumbnailPath,
        completed_at: new Date().toISOString(),
      })
      .eq("id", job.project_id);

    await logEvent(supabase, renderJobId, "info", "completed", "Render concluído.");
    void project; // reserved for future use (e.g. notifications)
  } catch (error) {
    await handleRenderFailure(supabase, job, error, log);
  } finally {
    await rm(jobDir, { recursive: true, force: true }).catch((cleanupError: unknown) => {
      log.warn({ err: cleanupError }, "failed to clean up job temp dir");
    });
  }
}

function assertCancelPoint(cancelRequestedAt: string | null): void {
  if (cancelRequestedAt) {
    throw new RenderCancelledEarlyError("Render cancelled before starting the heavy render step.");
  }
}

async function pollCancellation(
  supabase: MovioSupabaseClient,
  renderJobId: string,
  cancel: () => void,
  alreadyCancelled: boolean,
  log: Logger,
): Promise<void> {
  if (alreadyCancelled) return;
  try {
    const current = await getRenderJob(supabase, renderJobId);
    if (current.cancel_requested_at) {
      log.info("cancellation requested — aborting render");
      cancel();
    }
  } catch (error) {
    log.warn({ err: error }, "failed to poll cancellation state");
  }
}

async function markCancelled(supabase: MovioSupabaseClient, renderJobId: string, log: Logger): Promise<void> {
  await updateRenderJob(supabase, renderJobId, {
    status: "cancelled",
    finished_at: new Date().toISOString(),
  });
  await logEvent(supabase, renderJobId, "info", "cancelled", "Render cancelado antes de iniciar.");
  log.info("render job was already cancel-requested before pickup");
}

async function assertOutputValid(outputVideoPath: string): Promise<void> {
  const stats = await stat(outputVideoPath).catch(() => null);
  if (!stats || stats.size === 0) {
    throw new Error("Rendered output file is missing or empty.");
  }
}

async function buildAssetUrlMap(
  supabase: MovioSupabaseClient,
  assets: Awaited<ReturnType<typeof listProjectAssets>>,
): Promise<Record<string, string>> {
  const admin = supabase; // worker always runs with the service-role client already
  const entries = await Promise.all(
    assets.map(async (asset) => {
      const { data } = await admin.storage
        .from(STORAGE_BUCKETS.projectAssets)
        .createSignedUrl(asset.storage_path, ASSET_URL_TTL_SECONDS);
      return [asset.id, data?.signedUrl ?? null] as const;
    }),
  );
  return Object.fromEntries(entries.filter((entry): entry is [string, string] => Boolean(entry[1])));
}

async function uploadRenderOutputs(params: {
  supabase: MovioSupabaseClient;
  workspaceId: string;
  projectId: string;
  renderJobId: string;
  outputVideoPath: string;
  outputThumbnailPath: string;
}): Promise<{ videoPath: string; thumbnailPath: string }> {
  const { supabase, workspaceId, projectId, renderJobId } = params;
  const videoPath = `${workspaceId}/${projectId}/${renderJobId}/video.mp4`;
  const thumbnailPath = `${workspaceId}/${projectId}/${renderJobId}/thumbnail.jpg`;

  const [videoBuffer, thumbnailBuffer] = await Promise.all([
    readFileAsBuffer(params.outputVideoPath),
    readFileAsBuffer(params.outputThumbnailPath),
  ]);

  const [videoUpload, thumbnailUpload] = await Promise.all([
    supabase.storage
      .from(STORAGE_BUCKETS.renders)
      .upload(videoPath, videoBuffer, { contentType: "video/mp4", upsert: true }),
    supabase.storage
      .from(STORAGE_BUCKETS.renders)
      .upload(thumbnailPath, thumbnailBuffer, { contentType: "image/jpeg", upsert: true }),
  ]);

  if (videoUpload.error) throw new Error(`Failed to upload rendered video: ${videoUpload.error.message}`);
  if (thumbnailUpload.error) {
    throw new Error(`Failed to upload thumbnail: ${thumbnailUpload.error.message}`);
  }

  return { videoPath, thumbnailPath };
}

async function readFileAsBuffer(filePath: string) {
  const { readFile } = await import("node:fs/promises");
  return readFile(filePath);
}

async function handleRenderFailure(
  supabase: MovioSupabaseClient,
  job: Awaited<ReturnType<typeof getRenderJob>>,
  error: unknown,
  log: Logger,
): Promise<void> {
  const classification = classifyError(error);
  log.error({ err: error, classification }, "render job failed");
  await logEvent(supabase, job.id, "error", classification.code, classification.message);

  const canRetry = classification.retryable && job.attempt + 1 < job.max_attempts;

  if (canRetry) {
    await updateRenderJob(supabase, job.id, {
      status: "retrying",
      error_code: classification.code,
      error_message: classification.message,
    });
    // Re-enqueueing (with backoff) is the caller's responsibility — see
    // apps/video-renderer/src/render/queue.ts, which owns BullMQ scheduling.
    throw new RetryableRenderError(classification.message);
  }

  await updateRenderJob(supabase, job.id, {
    status: "failed",
    finished_at: new Date().toISOString(),
    error_code: classification.code,
    error_message: classification.message,
  });

  if (classification.code !== "cancelled") {
    await supabase
      .from("video_projects")
      .update({
        status: "failed",
        last_error_code: classification.code,
        last_error_message: classification.message,
      })
      .eq("id", job.project_id);
  }
}

async function logEvent(
  supabase: MovioSupabaseClient,
  renderJobId: string,
  level: "debug" | "info" | "warn" | "error",
  event: string,
  message: string,
): Promise<void> {
  await appendRenderLog(supabase, { render_job_id: renderJobId, level, event, message, details: {} });
}

export class RetryableRenderError extends Error {}

// createSupabaseServiceRoleClient re-exported for the queue module's convenience.
export { createSupabaseServiceRoleClient };
