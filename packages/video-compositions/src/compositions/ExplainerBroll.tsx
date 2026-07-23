import { AbsoluteFill } from "remotion";
import type { CompositionInputProps } from "../schemas/timeline.schema.js";
import { TimelineRenderer } from "./TimelineRenderer.js";

/**
 * "B-roll explicativo": the shared engine already covers narration, large
 * captions and scene pacing. The only addition here is a bottom gradient so
 * captions stay legible over busy b-roll footage.
 */
export function ExplainerBroll(props: CompositionInputProps) {
  return (
    <AbsoluteFill>
      <TimelineRenderer {...props} />
      <AbsoluteFill
        style={{
          background: "linear-gradient(to top, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 35%)",
        }}
      />
    </AbsoluteFill>
  );
}
