import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { getCaptionStyle } from "../utils/typography.js";

type CaptionStyle = "default" | "highlight" | "minimal" | "bold";
type CaptionPosition = "top" | "center" | "bottom";

export interface CaptionProps {
  text: string;
  style: CaptionStyle;
  position: CaptionPosition;
  /** Relative to the start of the enclosing Scene's Sequence, not the timeline. */
  startMs: number;
  endMs: number;
}

const JUSTIFY_CONTENT: Record<CaptionPosition, string> = {
  top: "flex-start",
  center: "center",
  bottom: "flex-end",
};

export function Caption({ text, style, position, startMs, endMs }: CaptionProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const frameMs = (frame / fps) * 1000;

  if (frameMs < startMs || frameMs > endMs) {
    return null;
  }

  return (
    <AbsoluteFill
      style={{
        justifyContent: JUSTIFY_CONTENT[position],
        alignItems: "center",
        padding: "0 64px",
        paddingTop: position === "top" ? 140 : 0,
        paddingBottom: position === "bottom" ? 160 : 0,
      }}
    >
      <div style={{ ...getCaptionStyle(style), maxWidth: "100%" }}>{text}</div>
    </AbsoluteFill>
  );
}
