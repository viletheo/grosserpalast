import { add } from "../../../space/rules/vector.js";
import { PAINT } from "../../constants/paint.js";
import type { Frame, Surface } from "../../types/surface.js";
import { stone } from "../plants.js";
import { randomAt } from "../random.js";
import { blob, strut } from "../shapes.js";
import { box, moveFrame, pointIn, shadow } from "../solids.js";
import { crystals } from "./cave.js";
import { block } from "../hulls.js";

export const brokenRing = (
  frame: Frame,
  width: number,
  height: number,
  variant: number,
): Surface[] => {
  const count = 22;
  return Array.from({ length: count }, (_, index) => {
    const t = index / (count - 1);
    const [side, level] =
      t < 0.34
        ? [-width / 2, (t / 0.34) * height]
        : t > 0.66
          ? [width / 2, ((1 - t) / 0.34) * height]
          : [((t - 0.5) / 0.16) * (width / 2), height];
    const roll = randomAt(variant, index);
    const base = pointIn(frame, [side, level, -0.1]);
    const inwards = add([0, 0, 0], frame.right, side === 0 ? 0 : -Math.sign(side) * 0.3);
    return [
      ...blob(
        frame,
        [side, level, 0.02],
        [0.2 + roll * 0.16, 0.24 + roll * 0.14, 0.26 + roll * 0.3],
        { part: "ground", color: PAINT.concrete, scale: 2 },
        variant + index,
        0.9,
      ),
      ...(index % 3 === 1
        ? strut(
            base,
            [
              base[0] + frame.out[0] * (0.5 + roll * 0.4) + inwards[0] * 0.5,
              base[1] - roll * 0.25,
              base[2] + frame.out[2] * (0.5 + roll * 0.4) + inwards[2] * 0.5,
            ],
            0.025,
            PAINT.rust,
          )
        : []),
    ];
  }).flat();
};

export const slab = (frame: Frame, width: number, lean: number): Surface[] => {
  const half = width / 2;
  const at = (side: number, height: number, ahead: number) =>
    pointIn(frame, [side, height, ahead]);
  return [
    ...strut(at(-half, 0.08, 0), at(half * 0.8, lean, 0.2), 0.16, PAINT.concrete),
    ...strut(at(-half, 0.08, 0.3), at(half * 0.7, lean * 0.9, 0.5), 0.17, PAINT.concrete),
    ...strut(at(-half * 0.9, 0.08, -0.3), at(half * 0.6, lean * 0.8, -0.1), 0.16, PAINT.concrete),
  ];
};

export const mineCart = (frame: Frame, variant: number): Surface[] => {
  const top = 1.05;
  const corner = (side: number, height: number, ahead: number) => {
    const wide = height > 0.5 ? 1 : 0.78;
    return pointIn(frame, [side * 0.5 * wide, height, ahead * 0.75 * wide]);
  };
  const sides = [
    [-1, -1, 1, -1],
    [1, -1, 1, 1],
    [1, 1, -1, 1],
    [-1, 1, -1, -1],
  ] as const;
  return [
    ...sides.flatMap(([a, b, c, d]) => [
      ...strut(corner(a, top, b), corner(c, top, d), 0.07, PAINT.steel),
      ...strut(corner(a, 0.35, b), corner(a, top, b), 0.07, PAINT.steel),
    ]),
    ...box(frame, [0, 0.68, 0], [0.82, 0.62, 1.3], PAINT.rust),
    ...[-0.5, 0.5].flatMap((ahead) =>
      [-0.42, 0.42].flatMap((side) =>
        box(frame, [side, 0.24, ahead], [0.08, 0.26, 0.26], PAINT.frame),
      ),
    ),
    ...[0, 1, 2, 3, 4].flatMap((index) =>
      blob(
        frame,
        [(randomAt(variant, index) - 0.5) * 0.6, 1.02, (index / 4 - 0.5) * 1],
        [0.24, 0.18, 0.22],
        stone(PAINT.limestone),
        variant + index,
        0.7,
      ),
    ),
    ...crystals(moveFrame(frame, [0.1, 1.05, 0.1]), variant),
    ...shadow(frame, [0, 0, 0], [0.9, 1.4], 0.55),
    ...block(frame, [0, 0.55, 0], [0.95, 1.1, 1.45]),
  ];
};

export const track = (sleepers: readonly Frame[]): Surface[] => [
  ...sleepers.flatMap((frame) =>
    box(frame, [0, 0.045, 0], [1.25, 0.08, 0.2], PAINT.bark, ["bottom"]),
  ),
  ...sleepers.slice(1).flatMap((frame, index) =>
    [-1, 1].flatMap((side) =>
      strut(
        pointIn(sleepers[index] ?? frame, [side * 0.42, 0.13, 0]),
        pointIn(frame, [side * 0.42, 0.13, 0]),
        0.07,
        PAINT.metal,
      ),
    ),
  ),
];

export const buffer = (beam: Frame, posts: Frame): Surface[] => [
  ...box(beam, [0, 0.35, 0], [1.5, 0.3, 0.25], PAINT.bark),
  ...[-0.5, 0.5].flatMap((side) =>
    box(posts, [side, 0.3, 0.1], [0.2, 0.6, 0.2], PAINT.bark, ["bottom"]),
  ),
];
