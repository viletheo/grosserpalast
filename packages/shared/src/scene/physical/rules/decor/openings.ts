import type { Frame, Rgb, Surface } from "../../types/surface.js";
import { panel } from "../solids.js";

export const window = (
  f: Frame,
  size: readonly [wide: number, tall: number],
  sky: Rgb,
  garden: Rgb,
): Surface[] => [
  { ...panel(f, [0, 0, 0.012], size, sky), colors: [garden, garden, sky, sky], glow: 1 },
];
