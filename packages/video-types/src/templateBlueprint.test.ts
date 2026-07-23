import { describe, expect, it } from "vitest";
import { buildTimelineFromTemplate, type TemplateBlueprint } from "./templateBlueprint.js";

const blueprint: TemplateBlueprint = {
  canvas: { width: 1080, height: 1920, fps: 30, backgroundColor: "#000000" },
  audio: { musicVolume: 0.4, voiceoverVolume: 1, originalAudioVolume: 0, duckOriginalAudio: false },
  branding: { watermarkEnabled: false },
  sceneDefaults: [
    { durationMs: 4000, fit: "cover", effect: "none", transitionOut: "cut" },
    { durationMs: 5000, fit: "cover", effect: "ken-burns", transitionOut: "fade", caption: { style: "default", position: "bottom" } },
  ],
};

const ASSET_A = "11111111-1111-4111-8111-111111111111";
const ASSET_B = "22222222-2222-4222-8222-222222222222";
const ASSET_C = "33333333-3333-4333-8333-333333333333";

describe("buildTimelineFromTemplate", () => {
  it("builds a valid timeline from assets and a blueprint", () => {
    const timeline = buildTimelineFromTemplate({
      templateKey: "explainer-broll",
      blueprint,
      visualAssets: [
        { id: ASSET_A, kind: "image" },
        { id: ASSET_B, kind: "video" },
      ],
    });

    expect(timeline.scenes).toHaveLength(2);
    expect(timeline.scenes[0]?.startMs).toBe(0);
    expect(timeline.scenes[1]?.startMs).toBe(4000);
    expect(timeline.canvas.durationMs).toBe(9000);
    expect(timeline.scenes[1]?.caption?.text).toContain("cena 2");
  });

  it("cycles scene defaults when there are more assets than defaults", () => {
    const timeline = buildTimelineFromTemplate({
      templateKey: "quick-list",
      blueprint,
      visualAssets: [
        { id: ASSET_A, kind: "image" },
        { id: ASSET_B, kind: "image" },
        { id: ASSET_C, kind: "video" },
      ],
    });

    expect(timeline.scenes).toHaveLength(3);
    expect(timeline.scenes[2]?.durationMs).toBe(blueprint.sceneDefaults[0]?.durationMs);
  });

  it("throws a clear error when there are no visual assets", () => {
    expect(() =>
      buildTimelineFromTemplate({ templateKey: "quick-list", blueprint, visualAssets: [] }),
    ).toThrow(/ao menos uma foto ou vídeo/);
  });

  it("attaches music/voiceover asset ids when provided", () => {
    const timeline = buildTimelineFromTemplate({
      templateKey: "quick-list",
      blueprint,
      visualAssets: [{ id: ASSET_A, kind: "image" }],
      musicAssetId: ASSET_B,
    });

    expect(timeline.audio.musicAssetId).toBe(ASSET_B);
  });
});
