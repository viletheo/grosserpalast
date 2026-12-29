import { band, ground, pane, soffit, treads } from "../../rules/grounds.js";
import { land } from "../../rules/land.js";
import { model } from "../../rules/models.js";
import { boulder, grown, growth } from "../../rules/plants.js";
import { ceilingPatch, floorPatch } from "../../rules/patches.js";
import { facade, run } from "../../rules/run.js";
import { flight, hall } from "../../rules/strips.js";
import { base } from "../../rules/surfaces.js";
import { beam, sunpatch } from "../../rules/sunlight.js";
import { lintel, trims, wall } from "../../rules/walls.js";

export const PARTS = {
  band,
  beam,
  boulder,
  base,
  ceilingPatch,
  facade,
  flight,
  floorPatch,
  ground,
  growth,
  hall,
  land,
  lintel,
  model,
  soffit,
  sunpatch,
  pane,
  run,
  grown,
  treads,
  trims,
  wall,
} as const;
