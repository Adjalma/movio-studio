import { AbsoluteFill, Audio } from "remotion";
import type { CompositionInputProps } from "../schemas/timeline.schema.js";
import { Scene } from "../components/Scene.js";
import { Overlay } from "../components/Overlay.js";
import { Watermark } from "../components/Watermark.js";

/**
 * Shared render engine used by every template composition. Templates differ
 * only in `template.config`-driven decoration (see the compositions/
 * folder) — the core scene/overlay/audio assembly lives here so it isn't
 * duplicated five times.
 */
export function TimelineRenderer({ timeline, assetUrls }: CompositionInputProps) {
  const { canvas, scenes, overlays, audio, branding } = timeline;

  const musicUrl = audio.musicAssetId ? assetUrls[audio.musicAssetId] : undefined;
  const voiceoverUrl = audio.voiceoverAssetId ? assetUrls[audio.voiceoverAssetId] : undefined;

  return (
    <AbsoluteFill style={{ backgroundColor: canvas.backgroundColor }}>
      {scenes.map((scene) => {
        const assetUrl = assetUrls[scene.assetId];
        if (!assetUrl) return null;
        return <Scene key={scene.id} scene={scene} assetUrl={assetUrl} />;
      })}

      {musicUrl ? <Audio src={musicUrl} volume={audio.musicVolume} /> : null}
      {voiceoverUrl ? <Audio src={voiceoverUrl} volume={audio.voiceoverVolume} /> : null}

      {overlays.map((overlay) => (
        <Overlay key={overlay.id} overlay={overlay} assetUrls={assetUrls} />
      ))}

      {branding.watermarkEnabled && branding.watermarkAssetId ? (
        <Watermark assetUrl={assetUrls[branding.watermarkAssetId]} />
      ) : null}
    </AbsoluteFill>
  );
}
