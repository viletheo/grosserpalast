import { FROST, IRON, STEEL } from "../../constants/paints.js";
import type { Frame, Rgb, Surface } from "../../types/surface.js";
import { block } from "../hulls.js";
import { glowing, prism } from "../shapes.js";
import { box, panel, shadow } from "../solids.js";

export const vent = (f: Frame, light: Rgb): Surface[] => [
  ...box(f, [0, 1.28, 0.47], [2.64, 2.56, 0.94], STEEL),
  panel(f, [0, 1.38, 0.95], [2.37, 1.74], IRON),
  ...Array.from({ length: 9 }, (_, i) => box(f, [0, 0.63 + i * 0.18, 0.99], [2.23, 0.062, 0.13], STEEL)).flat(),
  ...glowing([panel(f, [0, 2.38, 0.96], [1.89, 0.075], light)], 0.99),
  ...[-1.04, -0.93, -0.78, 0.69, 0.86, 1.03].flatMap((x, i) =>
    prism(f, [x, 2.53, 1.05], 0.09, -0.31 - (i % 3) * 0.13, 5, FROST, 0)),
  ...box(f, [0, 2.56, 0.56], [2.67, 0.095, 1.12], FROST),
  ...block(f, [0, 1.3, 0.52], [2.64, 2.6, 1.04]),
  ...shadow(f, [0, 0, 0.53], [2.64, 1.08]),
];
