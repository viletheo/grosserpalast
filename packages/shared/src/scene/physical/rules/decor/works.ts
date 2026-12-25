import { PAINT } from "../../constants/paint.js";
import type { Frame, Surface } from "../../types/surface.js";
import { randomAt } from "../random.js";
import { prism, strut } from "../shapes.js";
import { box, pointIn, shadow, sheet, turnFrame } from "../solids.js";

export const ladder = (frame: Frame): Surface[] => {
  const rail = (side: number, foot: number) =>
    strut(
      pointIn(frame, [side, 0, foot]),
      pointIn(frame, [side * 0.75, 1.9, 0]),
      0.06,
      PAINT.yellow,
    );
  return [
    ...[-0.3, 0.3].flatMap((side) => [...rail(side, 0.45), ...rail(side, -0.45)]),
    ...[0.35, 0.7, 1.05, 1.4, 1.75].flatMap((height) => {
      const lean = 0.45 * (1 - height / 1.9);
      const reach = 0.3 - 0.07 * (height / 1.9);
      return strut(
        pointIn(frame, [-reach, height, lean]),
        pointIn(frame, [reach, height, lean]),
        0.05,
        PAINT.metal,
      );
    }),
    ...box(frame, [0, 1.92, 0], [0.5, 0.05, 0.24], PAINT.metal),
  ];
};

export const bucket = (frame: Frame, inside: Surface["color"]): Surface[] => [
  ...prism(frame, [0, 0, 0], 0.13, 0.28, 10, PAINT.metal, 0.16),
  ...prism(frame, [0, 0.27, 0], 0.14, 0.015, 10, inside),
];

export const fallenPanel = (frame: Frame, variant: number): Surface[] => {
  const lean = 0.06 + randomAt(variant, 0) * 0.2;
  const at = (x: number, z: number, height: number) => pointIn(frame, [x, height, z]);
  return strut(at(-0.4, 0, 0.03), at(0.4, 0, lean), 0.03, PAINT.ceiling).concat(
    box(turnFrame(frame, randomAt(variant, 1) * 3), [0, 0.03, 0], [0.8, 0.04, 0.8], PAINT.ceiling, [
      "bottom",
    ]),
  );
};

export const looseCable = (frame: Frame, height: number, variant: number): Surface[] => {
  const low = height - 0.6 - randomAt(variant, 0) * 0.7;
  const [near, far] = [pointIn(frame, [-0.5, height, 0]), pointIn(frame, [0.4, height, 0.7])];
  const bottom = pointIn(frame, [0.1, low, 0.2]);
  return [...strut(near, bottom, 0.018, PAINT.black), ...strut(bottom, far, 0.018, PAINT.black)];
};

export const dustSheet = (frame: Frame): Surface[] => [
  sheet(frame, [0, 0.012, 0], [1.7, 1.9], PAINT.paper),
];

export const shade = (
  frame: Frame,
  size: readonly [width: number, deep: number],
  strength: number,
): Surface[] => shadow(frame, [0, 0, 0], size, strength);
