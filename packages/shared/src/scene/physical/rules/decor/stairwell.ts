import { PAINT } from "../../constants/paint.js";
import type { Frame, Surface } from "../../types/surface.js";
import { lettering } from "../lettering.js";
import { glowing, prism } from "../shapes.js";
import { box, panel } from "../solids.js";

export const extinguisher = (frame: Frame): Surface[] => [
  ...prism(frame, [0, 0.85, 0.14], 0.09, 0.42, 10, PAINT.alarm),
  ...prism(frame, [0, 1.27, 0.14], 0.05, 0.08, 8, PAINT.black),
  ...box(frame, [0, 1.05, 0.03], [0.24, 0.6, 0.04], PAINT.steel, ["back"]),
  panel(frame, [0, 1.62, 0.012], [0.26, 0.26], PAINT.alarm),
];

export const exitSign = (frame: Frame, height: number): Surface[] => [
  ...box(frame, [0, height, 0.05], [0.62, 0.24, 0.09], PAINT.frame, ["back"]),
  ...glowing([panel(frame, [0, height, 0.1], [0.56, 0.18], [0.2, 0.8, 0.42])], 1),
  ...lettering(frame, "EXIT", [0, height, 0.104], 0.13, PAINT.white),
];

export const bigLetter = (frame: Frame, text: string): Surface[] =>
  lettering(frame, text, [0, 1.75, 0.008], 0.62, PAINT.alarm);

export const locker = (frame: Frame): Surface[] =>
  box(frame, [0, 0.4, 0.2], [0.9, 0.8, 0.4], PAINT.steel, ["back", "bottom"]);

export const porchLight = (frame: Frame): Surface[] => [
  ...box(frame, [0, 3.02, 0.12], [0.4, 0.16, 0.3], PAINT.frame),
  ...glowing([panel(frame, [0, 3, 0.28], [0.3, 0.1], PAINT.bulb)], 1),
];
