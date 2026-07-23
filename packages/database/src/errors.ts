import type { PostgrestError } from "@supabase/supabase-js";

export class DatabaseQueryError extends Error {
  readonly code: string | undefined;
  override readonly cause: PostgrestError;

  constructor(operation: string, error: PostgrestError) {
    super(`${operation} failed: ${error.message}`);
    this.name = "DatabaseQueryError";
    this.code = error.code;
    this.cause = error;
  }
}

/** Throws DatabaseQueryError on a Postgrest error, otherwise returns non-null data. */
export function unwrap<T>(
  operation: string,
  result: { data: T | null; error: PostgrestError | null },
): T {
  if (result.error) {
    throw new DatabaseQueryError(operation, result.error);
  }
  if (result.data === null) {
    throw new DatabaseQueryError(operation, {
      message: "expected a row, got null",
      details: "",
      hint: "",
      code: "NO_ROW",
      name: "PostgrestError",
    } as PostgrestError);
  }
  return result.data;
}
