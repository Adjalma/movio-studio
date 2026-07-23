import { isAbsolute, extname, resolve, sep } from "node:path";
import { InvalidMediaPathError } from "./errors.js";

const ALLOWED_EXTENSIONS = new Set([
  ".mp4",
  ".mov",
  ".m4v",
  ".webm",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".mp3",
  ".wav",
  ".m4a",
  ".aac",
]);

/**
 * Ensures a local file path is absolute, sits inside the expected job
 * directory, and has an allowed media extension before it is ever handed to
 * ffmpeg/ffprobe. Prevents path traversal from a maliciously named asset.
 */
export function assertSafeMediaPath(filePath: string, allowedRootDir: string): string {
  if (!isAbsolute(filePath)) {
    throw new InvalidMediaPathError(filePath, "path must be absolute");
  }

  const resolvedRoot = resolve(allowedRootDir);
  const resolvedPath = resolve(filePath);

  if (resolvedPath !== resolvedRoot && !resolvedPath.startsWith(resolvedRoot + sep)) {
    throw new InvalidMediaPathError(filePath, `path escapes job directory ${resolvedRoot}`);
  }

  const extension = extname(resolvedPath).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(extension)) {
    throw new InvalidMediaPathError(filePath, `extension "${extension}" is not allowed`);
  }

  return resolvedPath;
}
