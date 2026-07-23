import type { Config } from "tailwindcss";
import uiPreset from "@movio-studio/ui/tailwind-preset";

export default {
  presets: [uiPreset],
  content: [
    "./src/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
    "../../packages/video-compositions/src/**/*.{ts,tsx}",
  ],
} satisfies Config;
