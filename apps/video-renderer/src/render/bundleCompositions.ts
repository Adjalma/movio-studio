import path from "node:path";
import { bundle } from "@remotion/bundler";
import type { Logger } from "../logger.js";

const ENTRY_POINT = path.resolve(
  import.meta.dirname,
  "../../../../packages/video-compositions/src/index.ts",
);

let bundleLocationPromise: Promise<string> | null = null;

/**
 * Webpack-bundles packages/video-compositions once per worker process and
 * reuses the result for every render job — re-bundling per job would add
 * tens of seconds to every single render for no benefit, since the
 * composition source doesn't change between jobs.
 */
export function getBundleLocation(logger: Logger): Promise<string> {
  if (!bundleLocationPromise) {
    logger.info({ entryPoint: ENTRY_POINT }, "bundling video-compositions for rendering");
    bundleLocationPromise = bundle({ entryPoint: ENTRY_POINT, webpackOverride: (config) => ({
      ...config,
      resolve: { ...config.resolve, extensionAlias: { ...config.resolve?.extensionAlias, ".js": [".js", ".ts", ".tsx"] } },
    }) }).then((location) => {
      logger.info({ location }, "video-compositions bundled");
      return location;
    }).catch((error: unknown) => { bundleLocationPromise = null; throw error; });
  }
  return bundleLocationPromise;
}
