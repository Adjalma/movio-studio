import { AbsoluteFill } from "remotion";
import { AnimatedText } from "./AnimatedText.js";

export interface CtaConfig {
  text: string;
  subtext?: string;
}

export function CTA({ config }: { config: CtaConfig }) {
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "flex-end",
        paddingBottom: 180,
        gap: 12,
      }}
    >
      <AnimatedText text={config.text} style={{ fontSize: 56 }} />
      {config.subtext ? (
        <AnimatedText appearAtFrame={4} text={config.subtext} style={{ fontSize: 32, fontWeight: 500 }} />
      ) : null}
    </AbsoluteFill>
  );
}
