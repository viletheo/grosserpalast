import { ground, masonry, strata, timber } from "../rules/finishes.js";
import type { Texture } from "../types/pattern.js";

export const TEXTURES = {
  ceramic: { width: 256, height: 256, pixels: () => masonry(6, 6, 0, 0.39) },
  brick: { width: 256, height: 256, pixels: () => masonry(5, 10, 0.5, 0.28) },
  paving: { width: 256, height: 256, pixels: () => masonry(3, 4, 0.5, 0.32) },
  sheetMetal: { width: 256, height: 256, pixels: () => masonry(2, 1, 0, 0.48) },
  bedrock: { width: 256, height: 256, pixels: () => strata(false) },
  glacier: { width: 256, height: 256, pixels: () => strata(true) },
  turf: { width: 256, height: 256, pixels: () => ground(0.41, 0.2) },
  silt: { width: 256, height: 256, pixels: () => ground(0.26, 0.12) },
  powder: { width: 256, height: 256, pixels: () => ground(0.12, 0.05) },
  wood: { width: 256, height: 256, pixels: timber },
} as const satisfies Readonly<Record<string, Texture>>;
