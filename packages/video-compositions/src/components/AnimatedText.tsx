import type { CSSProperties } from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

export interface AnimatedTextProps {
  text: string;
  /** Frame (relative to the current Sequence) at which the entrance animation starts. */
  appearAtFrame?: number;
  style?: CSSProperties;
}

export function AnimatedText({ text, appearAtFrame = 0, style }: AnimatedTextProps) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame: frame - appearAtFrame,
    fps,
    config: { damping: 14, stiffness: 140, mass: 0.6 },
  });

  return (
    <div
      style={{
        opacity: progress,
        transform: `translateY(${(1 - progress) * 24}px) scale(${0.9 + progress * 0.1})`,
        fontFamily: "Inter, system-ui, sans-serif",
        fontWeight: 800,
        color: "#FFFFFF",
        textAlign: "center",
        textShadow: "0 4px 18px rgba(0,0,0,0.75)",
        ...style,
      }}
    >
      {text}
    </div>
  );
}
