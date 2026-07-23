import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

export interface ProgressBarConfig {
  color?: string;
  trackColor?: string;
  position?: "top" | "bottom";
  heightPx?: number;
}

export function ProgressBar({ config }: { config: ProgressBarConfig }) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = Math.min(frame / Math.max(durationInFrames - 1, 1), 1);

  const position = config.position ?? "top";
  const height = config.heightPx ?? 8;

  return (
    <AbsoluteFill
      style={{
        justifyContent: position === "top" ? "flex-start" : "flex-end",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          height,
          width: "100%",
          backgroundColor: config.trackColor ?? "rgba(255,255,255,0.25)",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progress * 100}%`,
            backgroundColor: config.color ?? "#FFFFFF",
          }}
        />
      </div>
    </AbsoluteFill>
  );
}
