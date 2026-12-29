import { overhead, standard } from "../../rules/decor/lighting.js";
import { bench, paling, shelter, booth, shutter } from "../../rules/decor/civil.js";
import { tree, tuft, outcrop } from "../../rules/decor/flora.js";
import { pier } from "../../rules/decor/support.js";
import { basin, spring, vessel, formation, teeth } from "../../rules/decor/hydraulics.js";
import { crates, wheel, fountain } from "../../rules/decor/machinery.js";
import { window } from "../../rules/decor/openings.js";
import { vent } from "../../rules/decor/refrigeration.js";
import { block } from "../../rules/hulls.js";
import { pipes, strut } from "../../rules/shapes.js";
import { stripe } from "../../rules/strips.js";

export const OBJECTS = {
  pipes,
  stripe,
  strut,
  overhead,
  standard,
  bench,
  paling,
  shelter,
  booth,
  shutter,
  tree,
  tuft,
  outcrop,
  pier,
  basin,
  spring,
  vessel,
  formation,
  teeth,
  crates,
  wheel,
  fountain,
  vent,
  window,
  bulk: block,
} as const;
