import { describe, expect, it } from "vitest";
import { DatabaseQueryError, unwrap } from "./errors.js";

describe("unwrap", () => {
  it("returns data when there is no error", () => {
    expect(unwrap("op", { data: { id: "1" }, error: null })).toEqual({ id: "1" });
  });

  it("throws DatabaseQueryError when the query errored", () => {
    expect(() =>
      unwrap("op", {
        data: null,
        error: { message: "boom", details: "", hint: "", code: "500", name: "PostgrestError" },
      }),
    ).toThrow(DatabaseQueryError);
  });

  it("throws when data is null without an error (single() found nothing)", () => {
    expect(() => unwrap("op", { data: null, error: null })).toThrow(DatabaseQueryError);
  });
});
