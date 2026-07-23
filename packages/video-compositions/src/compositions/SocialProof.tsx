import { AbsoluteFill } from "remotion";
import type { CompositionInputProps } from "../schemas/timeline.schema.js";
import { TimelineRenderer } from "./TimelineRenderer.js";

interface SocialProofConfig {
  resultBadgeText?: string;
}

/**
 * "Case / prova social": frames the footage with a soft vignette (keeps
 * focus on the depoimento/print) and an optional result badge from
 * template.config, e.g. "+240% de vendas".
 */
export function SocialProof(props: CompositionInputProps) {
  const { timeline } = props;
  const config = timeline.template.config as SocialProofConfig;

  return (
    <AbsoluteFill>
      <TimelineRenderer {...props} />
      <AbsoluteFill
        style={{
          boxShadow: "inset 0 0 220px rgba(0,0,0,0.45)",
        }}
      />
      {config.resultBadgeText ? (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 96 }}>
          <div
            style={{
              fontFamily: "Inter, system-ui, sans-serif",
              fontSize: 44,
              fontWeight: 800,
              color: "#0B0B0F",
              backgroundColor: "#22C55E",
              padding: "12px 32px",
              borderRadius: 999,
            }}
          >
            {config.resultBadgeText}
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
}
