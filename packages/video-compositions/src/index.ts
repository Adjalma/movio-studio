import { registerRoot } from "remotion";
import { RemotionRoot } from "./Root.js";

registerRoot(RemotionRoot);

export { RemotionRoot } from "./Root.js";
export { compositionInputPropsSchema, type CompositionInputProps } from "./schemas/timeline.schema.js";
export { buildDefaultCompositionProps, buildDefaultTimeline } from "./defaultTimeline.js";
