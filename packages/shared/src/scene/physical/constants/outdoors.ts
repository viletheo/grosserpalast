import type { Climate, Sun } from "../types/outdoors.js";
import type { Rgb } from "../types/surface.js";

export const SUNS: Readonly<Record<Climate, Sun>> = {
  day: { way: [0.64, 0.49, -0.59], ambient: [0.58, 0.62, 0.69], direct: [0.61, 0.53, 0.39] },
  sun: { way: [-0.57, 0.76, 0.31], ambient: [0.56, 0.54, 0.56], direct: [0.75, 0.63, 0.45] },
  winter: { way: [0.89, 0.19, 0.41], ambient: [0.65, 0.69, 0.87], direct: [0.44, 0.35, 0.28] },
};

export const HAZE: Readonly<Record<Climate, { readonly color: Rgb; readonly density: number }>> = {
  day: { color: [0.84, 0.87, 0.81], density: 0.0058 },
  sun: { color: [0.99, 0.83, 0.64], density: 0.0047 },
  winter: { color: [0.91, 0.8, 0.82], density: 0.007 },
};

export const DOME = 900;
