import { describe, expect, it } from "vitest";
import type { TemplateBlueprint } from "@movio-studio/video-types";
import { buildTimelineFromPlan } from "./planTimeline.js";

const id = "11111111-1111-4111-8111-111111111111";
const blueprint: TemplateBlueprint = {
  canvas: { width: 1080, height: 1920, fps: 30, backgroundColor: "#000000" },
  audio: { musicVolume: 0.4, voiceoverVolume: 1, originalAudioVolume: 0, duckOriginalAudio: false },
  branding: { watermarkEnabled: false },
  sceneDefaults: [{ durationMs: 1000, fit: "cover" }],
};
const base = { templateKey: "quick-list" as const, blueprint, visualAssets: [{ id, kind: "image" as const }] };
const plan = { title: "Plano sintético", hook: "Gancho", cta: "Fim", warnings: [], scenes: [
  { assetId: id, durationMs: 1200, onScreenText: "Cena A" },
  { assetId: id, durationMs: 800, onScreenText: "Cena B" },
] };
describe("reviewed plan to timeline", () => {
  it("uses only supplied assets and computes contiguous duration", () => {
    const timeline = buildTimelineFromPlan({ ...base, plan });
    expect(timeline.canvas.durationMs).toBe(2000);
    expect(timeline.scenes.map((s) => s.startMs)).toEqual([0, 1200]);
    expect(timeline.scenes[0]?.caption?.text).toBe("Cena A");
  });
  it("rejects a referenced asset outside the project", () => {
    expect(() => buildTimelineFromPlan({ ...base, plan: { ...plan, scenes: [{ assetId: "22222222-2222-4222-8222-222222222222", durationMs: 1000 }] } })).toThrow("não pertence");
  });
});
