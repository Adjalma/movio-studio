import { AbsoluteFill, Sequence } from "remotion";
import type { CompositionInputProps } from "../schemas/timeline.schema.js";
import { TimelineRenderer } from "./TimelineRenderer.js";
import { AnimatedText } from "../components/AnimatedText.js";
import { msToFrames } from "../utils/frames.js";

/**
 * "Lista rápida" (3 dicas / 3 erros / 3 passos): stacks a numbered badge
 * (1, 2, 3, ...) over each scene in addition to the shared timeline render.
 */
export function QuickList(props: CompositionInputProps) {
  const { timeline } = props;
  const { fps } = timeline.canvas;

  return (
    <AbsoluteFill>
      <TimelineRenderer {...props} />
      {timeline.scenes.map((scene, index) => (
        <Sequence
          key={scene.id}
          from={msToFrames(scene.startMs, fps)}
          durationInFrames={msToFrames(scene.durationMs, fps)}
          layout="none"
        >
          <AbsoluteFill style={{ padding: 48, alignItems: "flex-start" }}>
            <AnimatedText
              text={String(index + 1)}
              style={{
                fontSize: 96,
                width: 120,
                height: 120,
                borderRadius: 999,
                backgroundColor: "rgba(0,0,0,0.55)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            />
          </AbsoluteFill>
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
