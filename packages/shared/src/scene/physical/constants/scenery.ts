import { frontages } from "../rules/decor/frontages.js";
import { crown, outcrop, tuft } from "../rules/decor/flora.js";
import { prism } from "../rules/shapes.js";
import type { Frame, Surface } from "../types/surface.js";
import { STONE, FROST, SNOW } from "./paints.js";

const HERE: Frame = { origin: [0, 0, 0], right: [1, 0, 0], out: [0, 0, 1] };

export const SCENERY = {
  terrace: () => frontages(HERE, 5, 10,
    { part: "brick", color: [0.765, 0.486, 0.365], scale: 2.4 }, [0.255, 0.463, 0.373], false),
  storefront: () => frontages(HERE, 3, 7,
    { part: "brick", color: [0.827, 0.675, 0.494], scale: 2.4 }, [0.635, 0.298, 0.216], false),
  cottage: () => frontages(HERE, 1, 6,
    { part: "wood", color: [0.553, 0.667, 0.741], scale: 2.4 }, [0.714, 0.455, 0.263], false),
  sandstone: () => frontages(HERE, 4, 10,
    { part: "paving", color: [0.82, 0.682, 0.49], scale: 2.4 }, [0.651, 0.31, 0.196], false),
  bazaar: () => frontages(HERE, 3, 7,
    { part: "brick", color: [0.776, 0.58, 0.408], scale: 2.4 }, [0.831, 0.557, 0.275], false),
  bungalow: () => frontages(HERE, 1, 6,
    { part: "paving", color: [0.851, 0.62, 0.416], scale: 2.4 }, [0.718, 0.302, 0.2], false),
  tenement: () => frontages(HERE, 5, 10,
    { part: "brick", color: [0.663, 0.4, 0.337], scale: 2.4 }, [0.518, 0.235, 0.275], true),
  bakery: () => frontages(HERE, 3, 7,
    { part: "brick", color: [0.694, 0.529, 0.482], scale: 2.4 }, [0.259, 0.302, 0.404], true),
  chalet: () => frontages(HERE, 1, 6,
    { part: "wood", color: [0.533, 0.58, 0.675], scale: 2.4 }, [0.557, 0.376, 0.318], true),
  canopy: () => crown(HERE, [0.38, 0.62, 0.18], false, 3),
  boulder: () => outcrop(HERE, STONE, [0.44, 0.59, 0.24], 0.98, 1),
  reed: () => tuft(HERE, [0.49, 0.63, 0.21], false, 3),
  headland: () => [
    ...prism(HERE, [0, -4, 0], 5, 8, 7, STONE, 2.55),
    ...prism(HERE, [0, 4, 0], 2.67, 1.45, 7, STONE, 1.29),
    ...prism(HERE, [2, -2, 0], 3.6, 5.5, 5, STONE, 1.75),
  ],
  copperLeaf: () => crown(HERE, [0.88, 0.47, 0.12], false, 1),
  shelfRock: () => outcrop(HERE, { ...STONE, color: [0.77, 0.45, 0.26] }, [0.93, 0.68, 0.42], 1.34, 5),
  straw: () => tuft(HERE, [0.89, 0.72, 0.31], false, 5),
  fir: () => crown(HERE, FROST, true, 5),
  snowcap: () => outcrop(HERE, STONE, FROST, 1.5, 4),
  drift: () => tuft(HERE, FROST, true, 1),
  pinnacle: () => [
    ...prism(HERE, [0, -3, 0], 5, 13, 6, STONE, 1.9),
    ...prism(HERE, [0, 8.1, 0], 2.65, 5, 6, SNOW, 0.7),
  ],
} as const satisfies Record<string, () => Surface[]>;
