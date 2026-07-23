import { z } from "zod";
import { runProcess } from "./safeSpawn.js";

const ffprobeStreamSchema = z.object({
  codec_type: z.string().optional(),
  codec_name: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  r_frame_rate: z.string().optional(),
  duration: z.string().optional(),
});

const ffprobeOutputSchema = z.object({
  format: z.object({
    duration: z.string().optional(),
    size: z.string().optional(),
    format_name: z.string().optional(),
  }),
  streams: z.array(ffprobeStreamSchema),
});

export interface MediaProbeResult {
  durationMs: number | null;
  width: number | null;
  height: number | null;
  fps: number | null;
  videoCodec: string | null;
  audioCodec: string | null;
  hasAudio: boolean;
  fileSizeBytes: number | null;
}

function parseFrameRate(rate: string | undefined): number | null {
  if (!rate) return null;
  const [numerator, denominator] = rate.split("/").map(Number);
  if (!numerator || !denominator) return null;
  return Math.round((numerator / denominator) * 100) / 100;
}

/**
 * Runs ffprobe against a local file and returns normalized metadata
 * (duration in ms, dimensions, fps, codecs, audio presence). Used right
 * after upload to populate video_assets.metadata.
 */
export async function probeMedia(filePath: string): Promise<MediaProbeResult> {
  const { stdout } = await runProcess("ffprobe", [
    "-v",
    "error",
    "-print_format",
    "json",
    "-show_format",
    "-show_streams",
    filePath,
  ]);

  const parsed = ffprobeOutputSchema.parse(JSON.parse(stdout));

  const videoStream = parsed.streams.find((stream) => stream.codec_type === "video");
  const audioStream = parsed.streams.find((stream) => stream.codec_type === "audio");

  const durationSeconds = Number(parsed.format.duration ?? videoStream?.duration);

  return {
    durationMs: Number.isFinite(durationSeconds) ? Math.round(durationSeconds * 1000) : null,
    width: videoStream?.width ?? null,
    height: videoStream?.height ?? null,
    fps: parseFrameRate(videoStream?.r_frame_rate),
    videoCodec: videoStream?.codec_name ?? null,
    audioCodec: audioStream?.codec_name ?? null,
    hasAudio: Boolean(audioStream),
    fileSizeBytes: parsed.format.size ? Number(parsed.format.size) : null,
  };
}

/** Used by health checks: resolves true if the ffprobe binary responds to -version. */
export async function checkFfprobeAvailable(): Promise<boolean> {
  try {
    await runProcess("ffprobe", ["-version"], { timeoutMs: 5000 });
    return true;
  } catch {
    return false;
  }
}

/** Used by health checks: resolves true if the ffmpeg binary responds to -version. */
export async function checkFfmpegAvailable(): Promise<boolean> {
  try {
    await runProcess("ffmpeg", ["-version"], { timeoutMs: 5000 });
    return true;
  } catch {
    return false;
  }
}
