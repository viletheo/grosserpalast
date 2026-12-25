import { doorway, lintel } from "../../rules/furniture.js";
import { ceilingPatch, floorPatch } from "../../rules/patches.js";
import { facade, run } from "../../rules/run.js";
import { flight, hall } from "../../rules/strips.js";
import { base, lid } from "../../rules/surfaces.js";
import { trims, wall } from "../../rules/walls.js";

export const PARTS = {
  base,
  ceilingPatch,
  doorway,
  facade,
  flight,
  floorPatch,
  hall,
  lid,
  lintel,
  run,
  trims,
  wall,
} as const;
