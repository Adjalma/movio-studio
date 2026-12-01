import { ZodError } from "zod";

/** Remotion doesn't export this helper from the package root; matches its own internal message format. */
function isUserCancelledRender(error: unknown): boolean {
  return error instanceof Error && error.message.toLowerCase().includes("cancelled");
}

export interface ErrorClassification {
  retryable: boolean;
  code: string;
  message: string;
}

/** Thrown when a job is cancelled before the heavy renderMedia() step even starts. */
export class RenderCancelledEarlyError extends Error {}

/**
 * Master doc, seção 13: validation/asset/timeline/authorization errors are
 * deterministic — retrying changes nothing, so they must not be retried.
 * Network/timeout/transient provider errors should be.
 */
export function classifyError(error: unknown): ErrorClassification {
  if (error instanceof ZodError) {
    return { retryable: false, code: "invalid_timeline", message: "Timeline inválida para renderização." };
  }

  if (isUserCancelledRender(error) || error instanceof RenderCancelledEarlyError) {
    return { retryable: false, code: "cancelled", message: "Render cancelado." };
  }

  if (error instanceof Error) {
    const transientPatterns = [
      "ECONNRESET",
      "ECONNREFUSED",
      "ETIMEDOUT",
      "EAI_AGAIN",
      "fetch failed",
      "network",
      "timeout",
      "socket hang up",
    ];
    const isTransient = transientPatterns.some((pattern) =>
      error.message.toLowerCase().includes(pattern.toLowerCase()),
    );

    return {
      retryable: isTransient,
      code: isTransient ? "transient_error" : "render_error",
      message: isTransient ? "Falha transitória no render. Tente novamente." : "Falha durante a renderização. Verifique a timeline e as mídias.",
    };
  }

  return { retryable: false, code: "unknown_error", message: "Erro desconhecido durante o render." };
}
