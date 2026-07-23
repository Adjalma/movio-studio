import type { CSSProperties } from "react";
import { AbsoluteFill, Img, OffthreadVideo, useVideoConfig } from "remotion";

type Fit = "cover" | "contain" | "blur-background";
type Position = "center" | "top" | "bottom" | "left" | "right";

const OBJECT_POSITION: Record<Position, string> = {
  center: "center",
  top: "top",
  bottom: "bottom",
  left: "left",
  right: "right",
};

export interface MediaFrameProps {
  kind: "video" | "image";
  src: string;
  fit: Fit;
  position: Position;
  sourceTrimStartMs?: number;
  sourceTrimEndMs?: number;
  speed?: number;
  style?: CSSProperties;
}

export function MediaFrame({
  kind,
  src,
  fit,
  position,
  sourceTrimStartMs,
  sourceTrimEndMs,
  speed,
  style,
}: MediaFrameProps) {
  const { fps } = useVideoConfig();
  const objectFit = fit === "blur-background" ? "contain" : fit;
  const objectPosition = OBJECT_POSITION[position];

  const foreground =
    kind === "image" ? (
      <Img
        src={src}
        style={{
          width: "100%",
          height: "100%",
          objectFit,
          objectPosition,
        }}
      />
    ) : (
      <OffthreadVideo
        src={src}
        startFrom={sourceTrimStartMs ? Math.round((sourceTrimStartMs / 1000) * fps) : undefined}
        endAt={sourceTrimEndMs ? Math.round((sourceTrimEndMs / 1000) * fps) : undefined}
        playbackRate={speed ?? 1}
        muted={fit === "blur-background"}
        style={{
          width: "100%",
          height: "100%",
          objectFit,
          objectPosition,
        }}
      />
    );

  if (fit !== "blur-background") {
    return <AbsoluteFill style={style}>{foreground}</AbsoluteFill>;
  }

  return (
    <AbsoluteFill style={style}>
      <AbsoluteFill style={{ filter: "blur(40px) brightness(0.6)", transform: "scale(1.15)" }}>
        {kind === "image" ? (
          <Img
            src={src}
            style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition }}
          />
        ) : (
          <OffthreadVideo
            src={src}
            muted
            style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition }}
          />
        )}
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        {foreground}
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
