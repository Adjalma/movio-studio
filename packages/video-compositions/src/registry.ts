import type { FC } from "react";
import type { TemplateKey } from "@movio-studio/video-types";
import type { CompositionInputProps } from "./schemas/timeline.schema.js";
import { QuickList } from "./compositions/QuickList.js";
import { ExplainerBroll } from "./compositions/ExplainerBroll.js";
import { BeforeAfter } from "./compositions/BeforeAfter.js";
import { SocialProof } from "./compositions/SocialProof.js";
import { ProductShowcase } from "./compositions/ProductShowcase.js";

/**
 * Side-effect-free (unlike the package's main entry, which calls
 * registerRoot() for the Remotion CLI/renderer). Consumers that just need
 * "which component renders template X" — e.g. apps/web's <Player> preview
 * — should import from here, not from ".".
 */
export const TEMPLATE_COMPONENTS: Record<TemplateKey, FC<CompositionInputProps>> = {
  "quick-list": QuickList,
  "explainer-broll": ExplainerBroll,
  "before-after": BeforeAfter,
  "social-proof": SocialProof,
  "product-showcase": ProductShowcase,
};
