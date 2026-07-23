import { describe, expect, it } from "vitest";
import { maskSensitiveText, truncateLog } from "./logMask.js";

describe("maskSensitiveText", () => {
  it("redacts signed URL query strings", () => {
    const input =
      "downloading https://storage.example.com/bucket/file.mp4?token=super-secret&x-amz-signature=abc123";

    const masked = maskSensitiveText(input);

    expect(masked).not.toContain("super-secret");
    expect(masked).not.toContain("abc123");
    expect(masked).toContain("https://storage.example.com/bucket/file.mp4?[redacted]");
  });

  it("leaves plain URLs without sensitive params untouched", () => {
    const input = "fetching https://example.com/health";
    expect(maskSensitiveText(input)).toBe(input);
  });

  it("leaves non-URL text untouched", () => {
    const input = "frame=120 fps=30 time=00:00:04.00";
    expect(maskSensitiveText(input)).toBe(input);
  });
});

describe("truncateLog", () => {
  it("keeps short strings untouched", () => {
    expect(truncateLog("hello", 100)).toBe("hello");
  });

  it("truncates long strings and keeps the tail", () => {
    const input = "a".repeat(100) + "TAIL";
    const result = truncateLog(input, 10);

    expect(result.endsWith("TAIL")).toBe(true);
    expect(result).toContain("truncated");
  });
});
