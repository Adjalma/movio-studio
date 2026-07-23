const SIGNED_URL_QUERY_PARAMS = ["token", "signature", "x-amz-signature", "x-amz-credential"];

/**
 * Redacts anything that looks like a signed URL or credential-bearing query
 * string from a log line before it is persisted. Render logs are visible to
 * end users (video_render_logs), so a full signed URL must never land there.
 */
export function maskSensitiveText(input: string): string {
  let masked = input;

  masked = masked.replace(/https?:\/\/[^\s"']+/gi, (url) => maskUrl(url));

  return masked;
}

function maskUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const hasSensitiveParam = SIGNED_URL_QUERY_PARAMS.some((param) =>
      parsed.searchParams.has(param),
    );

    if (!hasSensitiveParam) {
      return url;
    }

    return `${parsed.origin}${parsed.pathname}?[redacted]`;
  } catch {
    return url;
  }
}

/** Truncates a log buffer to a maximum length, keeping the tail (most recent lines). */
export function truncateLog(input: string, maxLength = 8000): string {
  if (input.length <= maxLength) return input;
  return `…[truncated ${input.length - maxLength} chars]…${input.slice(-maxLength)}`;
}
