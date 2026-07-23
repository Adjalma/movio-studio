import { describe, expect, it } from "vitest";
import {
  MAX_TIMELINE_DURATION_MS,
  parseVideoTimeline,
  safeParseVideoTimeline,
  TIMELINE_CANVAS_FPS,
  TIMELINE_CANVAS_HEIGHT,
  TIMELINE_CANVAS_WIDTH,
} from "./timeline.schema.js";

const ASSET_ID = "11111111-1111-4111-8111-111111111111";

function buildValidTimeline() {
  return {
    version: 1 as const,
    canvas: {
      width: TIMELINE_CANVAS_WIDTH,
      height: TIMELINE_CANVAS_HEIGHT,
      fps: TIMELINE_CANVAS_FPS,
      durationMs: 10_000,
      backgroundColor: "#000000",
    },
    template: {
      key: "quick-list" as const,
      config: {},
    },
    audio: {
      musicVolume: 0.5,
      voiceoverVolume: 1,
      originalAudioVolume: 0,
      duckOriginalAudio: false,
    },
    branding: {
      watermarkEnabled: false,
    },
    scenes: [
      {
        id: "scene-1",
        assetId: ASSET_ID,
        kind: "image" as const,
        startMs: 0,
        durationMs: 5_000,
        fit: "cover" as const,
        position: "center" as const,
      },
      {
        id: "scene-2",
        assetId: ASSET_ID,
        kind: "image" as const,
        startMs: 5_000,
        durationMs: 5_000,
        fit: "cover" as const,
        position: "center" as const,
      },
    ],
    overlays: [],
  };
}

describe("videoTimelineSchema", () => {
  it("accepts a well-formed timeline", () => {
    const timeline = parseVideoTimeline(buildValidTimeline());
    expect(timeline.scenes).toHaveLength(2);
  });

  it("rejects a canvas that isn't 1080x1920@30fps", () => {
    const input = buildValidTimeline();
    input.canvas.width = 1920 as unknown as typeof TIMELINE_CANVAS_WIDTH;

    const result = safeParseVideoTimeline(input);
    expect(result.success).toBe(false);
  });

  it("rejects overlapping scenes", () => {
    const input = buildValidTimeline();
    const secondScene = input.scenes[1];
    if (!secondScene) throw new Error("fixture missing scene");
    secondScene.startMs = 2_000;

    const result = safeParseVideoTimeline(input);
    expect(result.success).toBe(false);
  });

  it("rejects a scene that overruns the canvas duration", () => {
    const input = buildValidTimeline();
    const secondScene = input.scenes[1];
    if (!secondScene) throw new Error("fixture missing scene");
    secondScene.durationMs = 50_000;

    const result = safeParseVideoTimeline(input);
    expect(result.success).toBe(false);
  });

  it("rejects a timeline longer than the max allowed duration", () => {
    const input = buildValidTimeline();
    input.canvas.durationMs = MAX_TIMELINE_DURATION_MS + 1_000;

    const result = safeParseVideoTimeline(input);
    expect(result.success).toBe(false);
  });

  it("rejects captions with endMs before startMs", () => {
    const input = buildValidTimeline();
    const firstScene = input.scenes[0];
    if (!firstScene) throw new Error("fixture missing scene");
    (firstScene as Record<string, unknown>).caption = {
      text: "Olá",
      style: "default",
      position: "bottom",
      startMs: 1000,
      endMs: 500,
    };

    const result = safeParseVideoTimeline(input);
    expect(result.success).toBe(false);
  });

  it("rejects unknown/extra fields (strict schema)", () => {
    const input = { ...buildValidTimeline(), unexpected: true };

    const result = safeParseVideoTimeline(input);
    expect(result.success).toBe(false);
  });
});
