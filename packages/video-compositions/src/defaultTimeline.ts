import type { VideoTimeline } from "@movio-studio/video-types";
import {
  TIMELINE_CANVAS_FPS,
  TIMELINE_CANVAS_HEIGHT,
  TIMELINE_CANVAS_WIDTH,
} from "@movio-studio/video-types";
import type { CompositionInputProps } from "./schemas/timeline.schema.js";

const PLACEHOLDER_ASSET_ID = "00000000-0000-4000-8000-000000000001";

/** Sample timeline used as defaultProps in the Remotion Studio and as a render smoke-test fixture. */
export function buildDefaultTimeline(): VideoTimeline {
  return {
    version: 1,
    canvas: {
      width: TIMELINE_CANVAS_WIDTH,
      height: TIMELINE_CANVAS_HEIGHT,
      fps: TIMELINE_CANVAS_FPS,
      durationMs: 6000,
      backgroundColor: "#000000",
    },
    template: {
      key: "explainer-broll",
      config: {},
    },
    audio: {
      musicVolume: 0.4,
      voiceoverVolume: 1,
      originalAudioVolume: 0,
      duckOriginalAudio: false,
    },
    branding: {
      watermarkEnabled: false,
    },
    scenes: [
      {
        id: "scene-1",
        assetId: PLACEHOLDER_ASSET_ID,
        kind: "image",
        startMs: 0,
        durationMs: 6000,
        fit: "cover",
        position: "center",
        caption: {
          text: "Movio Studio",
          style: "default",
          position: "bottom",
          startMs: 0,
          endMs: 6000,
        },
      },
    ],
    overlays: [],
  };
}

/** 1x1 black PNG data URI — keeps the Studio/tests self-contained with no network dependency. */
const PLACEHOLDER_IMAGE_DATA_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

export function buildDefaultCompositionProps(): CompositionInputProps {
  return {
    timeline: buildDefaultTimeline(),
    assetUrls: {
      [PLACEHOLDER_ASSET_ID]: PLACEHOLDER_IMAGE_DATA_URI,
    },
  };
}
