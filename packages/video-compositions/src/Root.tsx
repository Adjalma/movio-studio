import { Composition } from "remotion";
import { compositionInputPropsSchema, type CompositionInputProps } from "./schemas/timeline.schema.js";
import { buildDefaultCompositionProps } from "./defaultTimeline.js";
import { msToFrames } from "./utils/frames.js";
import { QuickList } from "./compositions/QuickList.js";
import { ExplainerBroll } from "./compositions/ExplainerBroll.js";
import { BeforeAfter } from "./compositions/BeforeAfter.js";
import { SocialProof } from "./compositions/SocialProof.js";
import { ProductShowcase } from "./compositions/ProductShowcase.js";

const TEMPLATES = [
  { id: "quick-list", component: QuickList },
  { id: "explainer-broll", component: ExplainerBroll },
  { id: "before-after", component: BeforeAfter },
  { id: "social-proof", component: SocialProof },
  { id: "product-showcase", component: ProductShowcase },
] as const;

function calculateMetadata({ props }: { props: CompositionInputProps }) {
  const { canvas } = props.timeline;
  return {
    durationInFrames: msToFrames(canvas.durationMs, canvas.fps),
    fps: canvas.fps,
    width: canvas.width,
    height: canvas.height,
  };
}

export function RemotionRoot() {
  const defaultProps = buildDefaultCompositionProps();

  return (
    <>
      {TEMPLATES.map(({ id, component }) => (
        <Composition
          key={id}
          id={id}
          component={component}
          schema={compositionInputPropsSchema}
          defaultProps={defaultProps}
          durationInFrames={msToFrames(
            defaultProps.timeline.canvas.durationMs,
            defaultProps.timeline.canvas.fps,
          )}
          fps={defaultProps.timeline.canvas.fps}
          width={defaultProps.timeline.canvas.width}
          height={defaultProps.timeline.canvas.height}
          calculateMetadata={calculateMetadata}
        />
      ))}
    </>
  );
}
