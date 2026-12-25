import type { Surface } from "../types/surface.js";
import { antenna, cooler, skylight, tank, vent } from "../rules/decor/rooftop.js";
import {
  beacon,
  bigPine,
  bigTree,
  farPine,
  farTree,
  HERE,
  middleTree,
  rock,
  shrub,
} from "../rules/outdoors/scenery.js";
import { PAINT } from "./paint.js";

export const SCENERY = {
  oak: () => bigTree(7.6, 2.7, 11),
  elm: () => bigTree(9.2, 2.3, 23),
  birch: () => bigTree(8.2, 1.8, 41),
  pine: () => bigPine(9, 1.9),
  fir: () => bigPine(11, 1.7),
  middleTree: () => middleTree(PAINT.leaf, 7),
  farTree: () => farTree(PAINT.leaf),
  farPine,
  rock: () => rock(5),
  shrub: () => shrub(9),
  tank: () => tank(HERE),
  cooler: () => cooler(HERE),
  antenna: () => antenna(HERE, 5),
  vent: () => vent(HERE),
  skylight: () => skylight(HERE),
  beacon,
} as const satisfies Record<string, () => Surface[]>;
