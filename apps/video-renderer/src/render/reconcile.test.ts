import { describe, expect, it } from "vitest";
import { shouldReconcileFailure } from "./reconcile.js";

describe("terminal failure reconciliation", () => {
  const row = { status: "processing", updated_at: "2026-01-01T00:00:00Z" };
  it("reconciles only confirmed failure newer than the last database update", () => {
    expect(shouldReconcileFailure(row, Date.parse(row.updated_at) + 1000)).toBe(true);
    expect(shouldReconcileFailure(row, Date.parse(row.updated_at) - 1000)).toBe(false);
    expect(shouldReconcileFailure(row)).toBe(false);
  });
  it("does not change retrying, completed, failed, or cancelled jobs", () => {
    for (const status of ["retrying", "completed", "failed", "cancelled"]) {
      expect(shouldReconcileFailure({ ...row, status }, Date.parse(row.updated_at) + 1000)).toBe(false);
    }
  });
});
