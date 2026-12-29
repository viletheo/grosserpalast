import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine.js";
import { ratioOf, scaleOf, SHARP, sharpnessAfter } from "../../domain/rules/sharpness.js";

export const createSharpness = (
  engine: AbstractEngine,
  screenRatio: () => number,
): ((elapsed: number, busy: number) => void) => {
  let own = SHARP;
  let scale = 1;
  return (elapsed, busy) => {
    const ratio = ratioOf(screenRatio());
    own = sharpnessAfter(own, elapsed, busy, ratio);
    const next = scaleOf(own, ratio);
    if (next === scale) return;
    scale = next;
    engine.setHardwareScalingLevel(scale);
  };
};
