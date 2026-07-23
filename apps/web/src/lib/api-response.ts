import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DatabaseQueryError } from "@movio-studio/database";

/**
 * Every API route wraps its handler body in withApiRoute() so errors get a
 * consistent shape and a requestId for log correlation, and so raw
 * exception messages (which may include internal details) never reach the
 * client in production — see master doc seção 16 e docs/security.md.
 */
export function withApiRoute<Context>(
  handler: (request: Request, context: Context, requestId: string) => Promise<NextResponse>,
) {
  return async (request: Request, context: Context): Promise<NextResponse> => {
    const requestId = randomUUID();

    try {
      return await handler(request, context, requestId);
    } catch (error) {
      return handleApiError(error, requestId);
    }
  };
}

export function jsonOk<T>(data: T, init?: { status?: number }): NextResponse<T> {
  return NextResponse.json(data, { status: init?.status ?? 200 });
}

export function handleApiError(error: unknown, requestId: string): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: error.code, message: error.publicMessage, requestId },
      { status: error.status },
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: "invalid_input", message: "Dados inválidos.", issues: error.issues, requestId },
      { status: 400 },
    );
  }

  if (error instanceof DatabaseQueryError) {
    // RLS denials surface as Postgres error code 42501. A `.single()` that
    // matched zero rows (PGRST116) means either the row doesn't exist or
    // RLS hid it — both are indistinguishable from the client's point of
    // view and both should read as 404, not leak which one it was.
    if (error.code === "42501") {
      return NextResponse.json(
        { error: "forbidden", message: "Você não tem acesso a este recurso.", requestId },
        { status: 403 },
      );
    }
    if (error.code === "PGRST116" || error.code === "NO_ROW") {
      return NextResponse.json(
        { error: "not_found", message: "Recurso não encontrado.", requestId },
        { status: 404 },
      );
    }
    console.error(`[${requestId}] database error:`, error.message);
    return NextResponse.json(
      { error: "internal_error", message: "Erro interno. Tente novamente.", requestId },
      { status: 500 },
    );
  }

  console.error(`[${requestId}] unhandled error:`, error);
  return NextResponse.json(
    { error: "internal_error", message: "Erro interno. Tente novamente.", requestId },
    { status: 500 },
  );
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly publicMessage: string;

  constructor(status: number, code: string, publicMessage: string) {
    super(publicMessage);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.publicMessage = publicMessage;
  }
}

export const ApiErrors = {
  unauthorized: () => new ApiError(401, "unauthorized", "É necessário estar autenticado."),
  notFound: (resource: string) => new ApiError(404, "not_found", `${resource} não encontrado.`),
  forbidden: () => new ApiError(403, "forbidden", "Você não tem acesso a este recurso."),
};
