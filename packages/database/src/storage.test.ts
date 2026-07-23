import { describe, expect, it } from "vitest";
import {
  buildAssetStoragePath,
  buildRenderStoragePath,
  sanitizeFilename,
  validateAssetUpload,
} from "./storage.js";

describe("validateAssetUpload", () => {
  it("accepts a valid video upload", () => {
    const result = validateAssetUpload({ kind: "video", mimeType: "video/mp4", fileSizeBytes: 10 * 1024 * 1024 });
    expect(result.valid).toBe(true);
  });

  it("rejects a video over the 500MB limit", () => {
    const result = validateAssetUpload({
      kind: "video",
      mimeType: "video/mp4",
      fileSizeBytes: 501 * 1024 * 1024,
    });
    expect(result.valid).toBe(false);
  });

  it("rejects an image over the 20MB limit", () => {
    const result = validateAssetUpload({
      kind: "image",
      mimeType: "image/png",
      fileSizeBytes: 21 * 1024 * 1024,
    });
    expect(result.valid).toBe(false);
  });

  it("rejects a disallowed mime type for the given kind", () => {
    const result = validateAssetUpload({ kind: "image", mimeType: "video/mp4", fileSizeBytes: 1024 });
    expect(result.valid).toBe(false);
  });

  it("rejects an empty file", () => {
    const result = validateAssetUpload({ kind: "image", mimeType: "image/png", fileSizeBytes: 0 });
    expect(result.valid).toBe(false);
  });
});

describe("sanitizeFilename", () => {
  it("keeps safe characters untouched", () => {
    expect(sanitizeFilename("my-video_01.mp4")).toBe("my-video_01.mp4");
  });

  it("replaces unsafe characters", () => {
    expect(sanitizeFilename("weird name (1)/../file.mp4")).not.toMatch(/[/()]/);
  });
});

describe("path builders", () => {
  it("builds an asset path scoped by workspace/project/asset", () => {
    const path = buildAssetStoragePath({
      workspaceId: "ws1",
      projectId: "proj1",
      assetId: "asset1",
      filename: "clip.mp4",
    });
    expect(path).toBe("ws1/proj1/asset1/clip.mp4");
  });

  it("builds a render output path", () => {
    const path = buildRenderStoragePath({
      workspaceId: "ws1",
      projectId: "proj1",
      renderJobId: "job1",
      filename: "video.mp4",
    });
    expect(path).toBe("ws1/proj1/job1/video.mp4");
  });
});
