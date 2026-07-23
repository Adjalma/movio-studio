import { interpolate, Easing } from "remotion";
import type { CSSProperties } from "react";

export const TRANSITION_DURATION_MS = 350;
export const EFFECT_INTENSITY = 0.12;

type SceneEffect = "none" | "zoom-in" | "zoom-out" | "pan-left" | "pan-right" | "ken-burns";
type SceneTransition = "cut" | "fade" | "slide-left" | "slide-up" | "zoom";

/**
 * Continuous pan/zoom applied across the whole scene duration (Ken Burns
 * style). `progress` is 0 at the first frame of the scene and 1 at the last.
 */
export function getSceneEffectStyle(effect: SceneEffect | undefined, progress: number): CSSProperties {
  const clamped = Math.min(Math.max(progress, 0), 1);

  switch (effect) {
    case "zoom-in":
      return { transform: `scale(${1 + EFFECT_INTENSITY * clamped})` };
    case "zoom-out":
      return { transform: `scale(${1 + EFFECT_INTENSITY * (1 - clamped)})` };
    case "pan-left":
      return {
        transform: `scale(1.1) translateX(${interpolate(clamped, [0, 1], [2, -2])}%)`,
      };
    case "pan-right":
      return {
        transform: `scale(1.1) translateX(${interpolate(clamped, [0, 1], [-2, 2])}%)`,
      };
    case "ken-burns":
      return {
        transform: `scale(${interpolate(clamped, [0, 1], [1, 1.15])}) translateY(${interpolate(clamped, [0, 1], [1, -1])}%)`,
      };
    case "none":
    default:
      return {};
  }
}

/**
 * Applied only during the last TRANSITION_DURATION_MS of a scene.
 * `framesUntilSceneEnd` / `fps` determine how far into the outro we are.
 */
export function getTransitionOutStyle(
  transitionOut: SceneTransition | undefined,
  framesUntilSceneEnd: number,
  fps: number,
): CSSProperties {
  const transitionFrames = Math.round((TRANSITION_DURATION_MS / 1000) * fps);
  if (!transitionOut || transitionOut === "cut" || framesUntilSceneEnd > transitionFrames) {
    return {};
  }

  const progress = interpolate(framesUntilSceneEnd, [transitionFrames, 0], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.ease),
  });

  switch (transitionOut) {
    case "fade":
      return { opacity: 1 - progress };
    case "slide-left":
      return { transform: `translateX(${-progress * 100}%)` };
    case "slide-up":
      return { transform: `translateY(${-progress * 100}%)` };
    case "zoom":
      return { opacity: 1 - progress, transform: `scale(${1 + progress * 0.2})` };
    default:
      return {};
  }
}
