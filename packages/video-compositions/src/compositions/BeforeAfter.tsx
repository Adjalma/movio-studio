import { AbsoluteFill, Sequence } from "remotion";
import type { CompositionInputProps } from "../schemas/timeline.schema.js";
import { TimelineRenderer } from "./TimelineRenderer.js";
import { AnimatedText } from "../components/AnimatedText.js";
import { msToFrames } from "../utils/frames.js";

interface BeforeAfterConfig {
  beforeSceneIds?: string[];
  afterSceneIds?: string[];
}

/**
 * "Antes e depois": labels each scene as "Antes" or "Depois". The split is
 * configurable via template.config (beforeSceneIds/afterSceneIds); with no
 * config it falls back to the first half of scenes being "Antes".
 */
export function BeforeAfter(props: CompositionInputProps) {
  const { timeline } = props;
  const { fps } = timeline.canvas;
  const config = timeline.template.config as BeforeAfterConfig;

  const midpoint = Math.ceil(timeline.scenes.length / 2);

  return (
    <AbsoluteFill>
      <TimelineRenderer {...props} />
      {timeline.scenes.map((scene, index) => {
        const isBefore = config.beforeSceneIds
          ? config.beforeSceneIds.includes(scene.id)
          : index < midpoint;
        const isAfter = config.afterSceneIds
          ? config.afterSceneIds.includes(scene.id)
          : !isBefore;

        if (!isBefore && !isAfter) return null;

        return (
          <Sequence
            key={scene.id}
            from={msToFrames(scene.startMs, fps)}
            durationInFrames={msToFrames(scene.durationMs, fps)}
            layout="none"
          >
            <AbsoluteFill style={{ padding: 48, alignItems: "flex-start" }}>
              <AnimatedText
                text={isBefore ? "ANTES" : "DEPOIS"}
                style={{
                  fontSize: 40,
                  padding: "10px 28px",
                  borderRadius: 999,
                  backgroundColor: isBefore ? "rgba(220,38,38,0.85)" : "rgba(22,163,74,0.85)",
                }}
              />
            </AbsoluteFill>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}
