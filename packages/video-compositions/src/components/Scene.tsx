import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import type { VideoTimelineScene } from "@movio-studio/video-types";
import { MediaFrame } from "./MediaFrame.js";
import { Caption } from "./Caption.js";
import { getSceneEffectStyle, getTransitionOutStyle } from "../utils/transitions.js";
import { msToFrames } from "../utils/frames.js";

export interface SceneProps {
  scene: VideoTimelineScene;
  assetUrl: string;
}

export function Scene({ scene, assetUrl }: SceneProps) {
  const { fps } = useVideoConfig();
  const from = msToFrames(scene.startMs, fps);
  const durationInFrames = msToFrames(scene.durationMs, fps);

  return (
    <Sequence from={from} durationInFrames={durationInFrames} name={scene.id} layout="none">
      <SceneContent scene={scene} assetUrl={assetUrl} durationInFrames={durationInFrames} />
    </Sequence>
  );
}

function SceneContent({
  scene,
  assetUrl,
  durationInFrames,
}: SceneProps & { durationInFrames: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const effectProgress = durationInFrames > 1 ? frame / (durationInFrames - 1) : 0;
  const effectStyle = getSceneEffectStyle(scene.effect, effectProgress);
  const transitionStyle = getTransitionOutStyle(
    scene.transitionOut,
    durationInFrames - frame,
    fps,
  );

  return (
    <AbsoluteFill style={transitionStyle}>
      <AbsoluteFill style={effectStyle}>
        <MediaFrame
          kind={scene.kind}
          src={assetUrl}
          fit={scene.fit}
          position={scene.position}
          sourceTrimStartMs={scene.sourceTrimStartMs}
          sourceTrimEndMs={scene.sourceTrimEndMs}
          speed={scene.speed}
        />
      </AbsoluteFill>
      {scene.caption ? (
        <Caption
          text={scene.caption.text}
          style={scene.caption.style}
          position={scene.caption.position}
          startMs={scene.caption.startMs}
          endMs={scene.caption.endMs}
        />
      ) : null}
    </AbsoluteFill>
  );
}
