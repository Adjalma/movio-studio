import type { CSSProperties } from "react";

type CaptionStyle = "default" | "highlight" | "minimal" | "bold";

const BASE_CAPTION_STYLE: CSSProperties = {
  fontFamily: "Inter, system-ui, sans-serif",
  textAlign: "center",
  lineHeight: 1.25,
};

export function getCaptionStyle(style: CaptionStyle): CSSProperties {
  switch (style) {
    case "highlight":
      return {
        ...BASE_CAPTION_STYLE,
        fontSize: 58,
        fontWeight: 800,
        color: "#0B0B0F",
        backgroundColor: "#FFD639",
        padding: "10px 24px",
        borderRadius: 12,
      };
    case "minimal":
      return {
        ...BASE_CAPTION_STYLE,
        fontSize: 44,
        fontWeight: 500,
        color: "#FFFFFF",
        textShadow: "0 2px 12px rgba(0,0,0,0.65)",
      };
    case "bold":
      return {
        ...BASE_CAPTION_STYLE,
        fontSize: 64,
        fontWeight: 900,
        color: "#FFFFFF",
        textTransform: "uppercase",
        textShadow: "0 4px 18px rgba(0,0,0,0.75)",
      };
    case "default":
    default:
      return {
        ...BASE_CAPTION_STYLE,
        fontSize: 52,
        fontWeight: 700,
        color: "#FFFFFF",
        backgroundColor: "rgba(0,0,0,0.55)",
        padding: "8px 20px",
        borderRadius: 10,
      };
  }
}
