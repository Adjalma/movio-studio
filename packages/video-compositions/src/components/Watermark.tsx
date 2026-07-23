import { AbsoluteFill, Img } from "remotion";

export function Watermark({ assetUrl }: { assetUrl: string | undefined }) {
  if (!assetUrl) return null;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-start",
        alignItems: "flex-end",
        padding: 32,
        pointerEvents: "none",
      }}
    >
      <Img src={assetUrl} style={{ width: 140, opacity: 0.85 }} />
    </AbsoluteFill>
  );
}
