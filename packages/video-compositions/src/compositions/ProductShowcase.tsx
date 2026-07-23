import { AbsoluteFill } from "remotion";
import type { CompositionInputProps } from "../schemas/timeline.schema.js";
import { TimelineRenderer } from "./TimelineRenderer.js";

interface ProductShowcaseConfig {
  priceLabel?: string;
}

/**
 * "Produto/serviço": adds an optional price/offer sticker in the corner,
 * driven by template.config.priceLabel.
 */
export function ProductShowcase(props: CompositionInputProps) {
  const { timeline } = props;
  const config = timeline.template.config as ProductShowcaseConfig;

  return (
    <AbsoluteFill>
      <TimelineRenderer {...props} />
      {config.priceLabel ? (
        <AbsoluteFill style={{ alignItems: "flex-end", justifyContent: "flex-start", padding: 40 }}>
          <div
            style={{
              fontFamily: "Inter, system-ui, sans-serif",
              fontSize: 36,
              fontWeight: 800,
              color: "#FFFFFF",
              backgroundColor: "rgba(0,0,0,0.6)",
              padding: "10px 24px",
              borderRadius: 12,
              transform: "rotate(3deg)",
            }}
          >
            {config.priceLabel}
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
}
