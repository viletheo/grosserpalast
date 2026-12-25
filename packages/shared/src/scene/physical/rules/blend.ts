import type { Rgb } from "../types/surface.js";

export const blend = (first: Rgb, second: Rgb, t: number): Rgb => [
  first[0] + (second[0] - first[0]) * t,
  first[1] + (second[1] - first[1]) * t,
  first[2] + (second[2] - first[2]) * t,
];
