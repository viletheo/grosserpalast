import { PAINT } from "../../constants/paint.js";
import type { Frame, Surface } from "../../types/surface.js";
import { bark, boulder, flower, tuft } from "../plants.js";
import { randomAt } from "../random.js";
import { blob, glowing, prism, ringed } from "../shapes.js";
import { box, moveFrame, shadow, turnFrame } from "../solids.js";
import { lettering } from "../lettering.js";
import { block, post } from "../hulls.js";

export const flowerPatch = (frame: Frame, variant: number): Surface[] =>
  [0, 1, 2, 3, 4, 5].flatMap((index) =>
    flower(
      moveFrame(frame, [
        (randomAt(variant, index + 3) - 0.5) * 1.2,
        0,
        (randomAt(variant, index + 9) - 0.5) * 0.9,
      ]),
      variant + index,
    ),
  );

export const fungi = (frame: Frame, variant: number): Surface[] =>
  [0, 1, 2].flatMap((index) => {
    const place = moveFrame(frame, [
      (randomAt(variant, index) - 0.5) * 0.6,
      0,
      (randomAt(variant, index + 4) - 0.5) * 0.5,
    ]);
    const tall = 0.14 + randomAt(variant, index + 8) * 0.14;
    return [
      ...prism(place, [0, 0, 0], 0.035, tall, 5, PAINT.label),
      ...blob(place, [0, tall, 0], [0.12, 0.07, 0.12], PAINT.alarm, variant + index, 0),
    ];
  });

export const campfire = (frame: Frame): Surface[] => [
  ...ringed([0, 0, 0], 0.62, 9, (place, index) =>
    boulder(moveFrame(frame, place), 0.17, PAINT.stone, index),
  ),
  ...[0, 1, 2].flatMap((index) =>
    box(turnFrame(frame, (index * Math.PI) / 3), [0, 0.09, 0], [0.8, 0.11, 0.11], PAINT.bark),
  ),
  ...glowing(prism(frame, [0, 0.1, 0], 0.2, 0.5, 6, [1, 0.62, 0.2], 0), 1),
  ...glowing(prism(frame, [0.1, 0.1, 0.06], 0.12, 0.34, 5, [1, 0.85, 0.4], 0), 1),
];

export const log = (frame: Frame, length = 1.7): Surface[] => [
  ...box(frame, [0, 0.21, 0], [length, 0.4, 0.4], bark),
  ...shadow(frame, [0, 0, 0], [length, 0.4], 0.4),
  ...block(frame, [0, 0.21, 0], [length, 0.42, 0.4]),
];

export const stump = (frame: Frame, radius: number): Surface[] => [
  ...prism(frame, [0, 0, 0], radius * 1.15, 0.42, 9, bark, radius),
  ...prism(frame, [0, 0.42, 0], radius * 0.92, 0.012, 9, PAINT.crate),
  ...post(frame, [0, 0, 0], radius * 1.05, 0.43),
];

export const signpost = (frame: Frame): Surface[] => [
  ...box(frame, [0, 1, 0], [0.12, 2, 0.12], PAINT.bark, ["bottom"]),
  ...[0.5, -0.6].flatMap((turn, index) => {
    const board = turnFrame(moveFrame(frame, [0, 1.75 - index * 0.36, 0]), turn);
    return [
      ...box(board, [0.35, 0, 0.09], [1, 0.26, 0.05], PAINT.crate),
      ...lettering(board, index === 0 ? "TRAIL" : "GLADE", [0.35, 0, 0.12], 0.15, PAINT.ink),
    ];
  }),
];

export const lake = (frame: Frame, wide: number, deep: number, variant: number): Surface[] => [
  ...glowing(
    blob(frame, [0, 0.01, 0], [wide, 0.03, deep], PAINT.water, variant, 0.25).filter(
      ({ facing }) => facing[1] > 0,
    ),
    0.92,
  ),
  ...ringed([0, 0, 0], 1, 16, (place, index) =>
    index % 4 === 3
      ? tuft(moveFrame(frame, [place[0] * wide * 1.04, 0, place[2] * deep * 1.04]), variant + index)
      : boulder(
          moveFrame(frame, [place[0] * wide, 0, place[2] * deep]),
          0.22 + randomAt(variant, index) * 0.26,
          PAINT.stone,
          variant + index,
        ),
  ),
];
