import { describe, expect, it } from "vitest";
import { buildDefaultCompositionProps } from "./defaultTimeline.js";
import { compositionInputPropsSchema } from "./schemas/timeline.schema.js";

describe("buildDefaultCompositionProps", () => {
  it("produces props that satisfy compositionInputPropsSchema", () => {
    const result = compositionInputPropsSchema.safeParse(buildDefaultCompositionProps());
    expect(result.success).toBe(true);
  });
});
