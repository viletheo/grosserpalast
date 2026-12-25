import { PAINT } from "../../constants/paint.js";
import type { Frame, Paint, Rgb, Surface } from "../../types/surface.js";
import { lettering } from "../lettering.js";
import { box, frameFacing, panel } from "../solids.js";
import { block } from "../hulls.js";

export const portal = (
  frame: Frame,
  width: number,
  height: number,
  color: Rgb,
  wall: Paint,
  titles: readonly [front: string, back: string],
): Surface[] => {
  const opening = 2.45;
  const behind = frameFacing(frame.origin, [-frame.out[0], 0, -frame.out[2]]);
  return [
    ...[-1, 1].flatMap((side) =>
      box(
        frame,
        [side * (width / 2 - 0.1), opening / 2, 0],
        [0.2, opening, 0.34],
        color,
        ["bottom"],
      ),
    ),
    ...[-1, 1].flatMap((side) =>
      block(frame, [side * (width / 2 - 0.1), opening / 2, 0], [0.2, opening, 0.34]),
    ),
    ...box(frame, [0, opening - 0.08, 0], [width - 0.4, 0.16, 0.34], color),
    ...box(
      frame,
      [0, (opening + height) / 2, 0],
      [width, height - opening, 0.22],
      wall,
      ["top"],
    ),
    ...lettering(behind, titles[0], [0, (opening + height) / 2, 0.116], 0.24, PAINT.ink),
    ...lettering(frame, titles[1], [0, (opening + height) / 2, 0.116], 0.24, PAINT.ink),
  ];
};

export const openDoor = (frame: Frame, color: Rgb): Surface[] => [
  ...box(frame, [0, 1.17, 0.07], [1.15, 2.3, 0.07], color, ["bottom", "back"]),
  ...box(frame, [0, 1.05, 0.13], [0.85, 0.06, 0.06], PAINT.metal, ["back"]),
  ...box(frame, [0, 1.75, 0.105], [0.3, 0.5, 0.01], PAINT.screen, ["back"]),
  panel(frame, [0, 0.22, 0.108], [1.05, 0.3], PAINT.metal),
];
