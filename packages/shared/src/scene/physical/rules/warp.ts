import type { Vector } from "../../space/types/vector.js";
import type { Surface } from "../types/surface.js";

export const warpAt = ([x, y, z]: Vector, amount: number): Vector => {
  const a = Math.sin(x * 0.83 + Math.sin(z * 0.61) * 1.3 + y * 0.47);
  const b = Math.sin(z * 0.91 + Math.sin(x * 0.53 + 1.7) * 1.2 - y * 0.59);
  const c = Math.sin(x * 1.97 - z * 1.43 + y * 1.31);
  const d = Math.sin(z * 2.11 + x * 1.21 - y * 1.73);
  return [
    x + amount * (0.62 * b + 0.38 * d),
    y + amount * 0.42 * (0.6 * Math.sin(x * 0.67 + z * 0.74) + 0.4 * c * d),
    z + amount * (0.62 * a + 0.38 * c),
  ];
};

export const warped = (surfaces: readonly Surface[], amount: number): Surface[] =>
  surfaces.map((surface) => ({
    ...surface,
    points: surface.points.map((point) => warpAt(point, amount)),
  }));
