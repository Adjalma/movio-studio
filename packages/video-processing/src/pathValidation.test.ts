import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { InvalidMediaPathError } from "./errors.js";
import { assertSafeMediaPath } from "./pathValidation.js";

const jobDir = resolve("/tmp/movio/job-123");

describe("assertSafeMediaPath", () => {
  it("accepts a path inside the job directory with an allowed extension", () => {
    const filePath = join(jobDir, "asset.mp4");
    expect(assertSafeMediaPath(filePath, jobDir)).toBe(resolve(filePath));
  });

  it("rejects a relative path", () => {
    expect(() => assertSafeMediaPath("asset.mp4", jobDir)).toThrow(InvalidMediaPathError);
  });

  it("rejects a path that escapes the job directory", () => {
    const escaped = join(jobDir, "..", "..", "etc", "passwd.mp4");
    expect(() => assertSafeMediaPath(escaped, jobDir)).toThrow(InvalidMediaPathError);
  });

  it("rejects a disallowed extension", () => {
    const filePath = join(jobDir, "script.sh");
    expect(() => assertSafeMediaPath(filePath, jobDir)).toThrow(InvalidMediaPathError);
  });
});
