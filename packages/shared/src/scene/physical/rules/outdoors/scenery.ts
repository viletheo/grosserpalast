import { PAINT } from "../../constants/paint.js";
import type { Frame, Rgb, Surface } from "../../types/surface.js";
import { bark, boulder, bush, foliage, pine, tree } from "../plants.js";
import { blob, glowing, prism } from "../shapes.js";
import { box } from "../solids.js";

export const HERE: Frame = { origin: [0, 0, 0], right: [1, 0, 0], out: [0, 0, 1] };

export const farTree = (color: Rgb): Surface[] => [
  ...prism(HERE, [0, -0.6, 0], 0.24, 4, 3, bark, 0.18),
  ...prism(HERE, [0, 3, 0], 1.5, 1.7, 6, foliage(color), 2.4),
  ...prism(HERE, [0, 4.7, 0], 2.4, 3, 6, foliage(color), 0.7),
];

export const middleTree = (color: Rgb, seed: number): Surface[] => [
  ...prism(HERE, [0, -0.6, 0], 0.24, 4.2, 4, bark, 0.14),
  ...blob(HERE, [0, 5.4, 0], [2.3, 2.7, 2.3], foliage(color), seed, 0.55),
];

export const farPine = (): Surface[] => [
  ...prism(HERE, [0, -0.6, 0], 0.2, 2.4, 3, bark, 0.16),
  ...[0, 1, 2].flatMap((tier) =>
    prism(HERE, [0, 1.4 + tier * 2, 0], 1.9 - tier * 0.5, 3, 6, foliage(PAINT.fern), 0),
  ),
];

export const bigTree = (height: number, crown: number, seed: number): Surface[] => [
  ...prism(HERE, [0, -0.8, 0], 0.3, 1, 7, bark, 0.26),
  ...tree(HERE, height, crown, seed),
];

export const bigPine = (height: number, reach: number): Surface[] => [
  ...prism(HERE, [0, -0.8, 0], 0.26, 1, 6, bark, 0.22),
  ...pine(HERE, height, reach),
];

export const rock = (seed: number): Surface[] => boulder(HERE, 1, PAINT.stone, seed);

export const shrub = (seed: number): Surface[] => bush(HERE, 1, seed);

export const beacon = (): Surface[] => [
  ...box(HERE, [0, 2, 0], [0.18, 4, 0.18], PAINT.metal, ["bottom"]),
  ...glowing(blob(HERE, [0, 4.1, 0], [0.45, 0.45, 0.45], PAINT.alarm, 1, 0), 1),
];
