/** Standalone real render smoke: no queue, credentials or external media. */
import { mkdtemp, rm, writeFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { selectComposition, renderMedia, renderStill } from "@remotion/renderer";
import { probeMedia } from "@movio-studio/video-processing";
import { buildDefaultCompositionProps } from "../../../../packages/video-compositions/src/defaultTimeline.js";
import { getBundleLocation } from "./bundleCompositions.js";
import { assertOutputValid } from "./renderPipeline.js";
import { createLogger } from "../logger.js";

const dir = await mkdtemp(path.join(tmpdir(), "movio-smoke-"));
let bundleDir: string | undefined;
try {
  const props = buildDefaultCompositionProps();
  props.timeline.canvas.durationMs = 1000;
  for (const scene of props.timeline.scenes) {
    scene.durationMs = 1000;
    if (scene.caption) scene.caption.endMs = 1000;
  }
  const serveUrl = await getBundleLocation(createLogger("info"));
  bundleDir = serveUrl;
  const browserExecutable = process.env.RENDERER_BROWSER_EXECUTABLE ?? null;
  const composition = await selectComposition({ serveUrl, id: props.timeline.template.key, inputProps: props, browserExecutable });
  const outputLocation = path.join(dir, "synthetic.mp4");
  await renderMedia({ composition, serveUrl, inputProps: props, outputLocation, codec: "h264", browserExecutable, concurrency: 1, timeoutInMilliseconds: 60_000 });
  await assertOutputValid(outputLocation, props.timeline.canvas);
  const thumbnail = path.join(dir, "thumbnail.jpg");
  await renderStill({ composition, serveUrl, inputProps: props, output: thumbnail, frame: 0, imageFormat: "jpeg", browserExecutable });
  if (!(await stat(thumbnail)).size) throw new Error("Thumbnail is empty.");
  const corrupt = path.join(dir, "corrupt.mp4");
  await writeFile(corrupt, "synthetic invalid MP4");
  let rejected = false;
  try { await assertOutputValid(corrupt, props.timeline.canvas); } catch { rejected = true; }
  if (!rejected) throw new Error("Invalid media was not rejected.");
  console.info(JSON.stringify({ ...await probeMedia(outputLocation), thumbnail: "ok", invalidOutputRejected: rejected }));
} finally {
  await rm(dir, { recursive: true, force: true });
  if (bundleDir && path.basename(bundleDir).startsWith("remotion-webpack-bundle-")) await rm(bundleDir, { recursive: true, force: true });
}
