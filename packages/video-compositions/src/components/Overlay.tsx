import { Sequence, useVideoConfig } from "remotion";
import type { VideoTimelineOverlay } from "@movio-studio/video-types";
import { AnimatedText } from "./AnimatedText.js";
import { CTA, type CtaConfig } from "./CTA.js";
import { ProgressBar, type ProgressBarConfig } from "./ProgressBar.js";
import { Watermark } from "./Watermark.js";
import { msToFrames } from "../utils/frames.js";

export interface OverlayProps {
  overlay: VideoTimelineOverlay;
  assetUrls: Record<string, string>;
}

export function Overlay({ overlay, assetUrls }: OverlayProps) {
  const { fps } = useVideoConfig();
  const from = msToFrames(overlay.startMs, fps);
  const durationInFrames = Math.max(msToFrames(overlay.endMs - overlay.startMs, fps), 1);

  return (
    <Sequence from={from} durationInFrames={durationInFrames} name={overlay.id} layout="none">
      <OverlayContent overlay={overlay} assetUrls={assetUrls} />
    </Sequence>
  );
}

function OverlayContent({ overlay, assetUrls }: OverlayProps) {
  switch (overlay.type) {
    case "cta":
      return <CTA config={overlay.config as unknown as CtaConfig} />;
    case "progress-bar":
      return <ProgressBar config={overlay.config as unknown as ProgressBarConfig} />;
    case "watermark": {
      const assetId = (overlay.config as { assetId?: string }).assetId;
      return <Watermark assetUrl={assetId ? assetUrls[assetId] : undefined} />;
    }
    case "text": {
      const config = overlay.config as { text?: string; fontSize?: number };
      if (!config.text) return null;
      return (
        <AnimatedText
          text={config.text}
          style={{ fontSize: config.fontSize ?? 48, position: "absolute", inset: 0 }}
        />
      );
    }
    default:
      return null;
  }
}
