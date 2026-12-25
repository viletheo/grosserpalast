import { PAINT } from "../../constants/paint.js";
import type { Frame, Rgb, Surface } from "../../types/surface.js";
import { facingOf } from "../face.js";
import { randomAt } from "../random.js";
import { glowing, prism, ringed } from "../shapes.js";
import { box, moveFrame, panel, pointIn, shadow } from "../solids.js";
import { add } from "../../../space/rules/vector.js";
import { block, post } from "../hulls.js";

export const barrel = (frame: Frame, variant: number): Surface[] => {
  const color = randomAt(variant, 0) < 0.5 ? PAINT.drum : PAINT.rust;
  return [
    ...prism(frame, [0, 0, 0], 0.29, 0.86, 12, color),
    ...[0.06, 0.42, 0.78].flatMap((height) =>
      prism(frame, [0, height, 0], 0.305, 0.04, 12, PAINT.frame),
    ),
    ...shadow(frame, [0, 0, 0], [0.4, 0.4], 0.6),
  ...post(frame, [0, 0, 0], 0.29, 0.86),
  ];
};

export const crate = (frame: Frame, size: number): Surface[] => [
  ...box(frame, [0, size / 2, 0], [size, size, size], PAINT.crate, ["bottom"]),
  ...[0.05, 0.95].flatMap((level) =>
    box(frame, [0, size * level, 0], [size + 0.03, 0.07, size + 0.03], PAINT.wood),
  ),
  ...shadow(frame, [0, 0, 0], [size, size], 0.6),
  ...block(frame, [0, size / 2, 0], [size, size, size]),
];

export const fuseBox = (frame: Frame): Surface[] => [
  ...box(frame, [0, 1.45, 0.09], [0.6, 0.85, 0.18], PAINT.steel, ["back"]),
  panel(frame, [0, 1.62, 0.185], [0.26, 0.2], PAINT.yellow),
  panel(frame, [0, 1.62, 0.188], [0.06, 0.13], PAINT.black),
  ...glowing([panel(frame, [-0.16, 1.22, 0.185], [0.05, 0.05], PAINT.alarm)], 1),
  ...glowing([panel(frame, [-0.04, 1.22, 0.185], [0.05, 0.05], [0.4, 1, 0.5])], 1),
  ...box(frame, [0.18, 2.45, 0.06], [0.06, 1.1, 0.06], PAINT.pipe, ["back"]),
];

export const railing = (frame: Frame, length: number): Surface[] => [
  ...block(frame, [0, 0.52, 0], [length, 1.04, 0.05]),
  ...[0.55, 1.02].flatMap((height) =>
    box(frame, [0, height, 0], [length, 0.05, 0.05], PAINT.yellow),
  ),
  ...[-0.5, -0.17, 0.17, 0.5].flatMap((place) =>
    box(frame, [place * length, 0.51, 0], [0.05, 1.02, 0.05], PAINT.yellow, ["bottom"]),
  ),
];

export const boiler = (frame: Frame, height: number, ceiling: number): Surface[] => [
  ...prism(frame, [0, 0.15, 0], 0.95, height - 0.6, 14, PAINT.rust),
  ...prism(frame, [0, height - 0.45, 0], 0.95, 0.45, 14, PAINT.rust, 0.35),
  ...[0.12, 0.45, 0.78].flatMap((level) =>
    prism(frame, [0, level * height, 0], 0.98, 0.08, 14, PAINT.steel),
  ),
  ...prism(frame, [0, 0, 0], 1.08, 0.15, 14, PAINT.frame),
  ...prism(frame, [0, height, 0], 0.2, ceiling - height, 8, PAINT.pipe),
  ...box(frame, [0, 0.72, 0.94], [0.56, 0.46, 0.12], PAINT.frame),
  ...glowing([panel(frame, [0, 0.72, 1.01], [0.38, 0.16], [1, 0.55, 0.2])], 1),
  ...box(frame, [0, 1.5, 0.96], [0.34, 0.34, 0.08], PAINT.steel),
  panel(frame, [0, 1.5, 1.01], [0.26, 0.26], PAINT.label),
  ...shadow(frame, [0, 0, 0], [1.6, 1.6], 0.6),
  ...post(frame, [0, 0, 0], 0.97, 3),
];

export const turbine = (frame: Frame, length: number): Surface[] => {
  const middle = 1.35;
  const lying: Frame = { ...frame, origin: pointIn(frame, [0, middle, 0]) };
  const ring = (radius: number, along: number) =>
    Array.from({ length: 14 }, (_, index) => {
      const angle = (index / 14) * Math.PI * 2;
      return pointIn(lying, [along, Math.sin(angle) * radius, Math.cos(angle) * radius]);
    });
  const drum = (radius: number, from: number, to: number, color: Rgb): Surface[] => {
    const [first, second] = [ring(radius, from), ring(radius, to)];
    return first.flatMap((point, index): Surface[] => {
      const next = (index + 1) % 14;
      const [a, b, c] = [first[next], second[next], second[index]];
      if (!a || !b || !c) return [];
      const points = [point, a, b, c];
      const center = pointIn(lying, [from, 0, 0]);
      return [
        {
          points,
          facing: facingOf(points, add(point, center, -1)),
          part: "plain",
          color,
        },
      ];
    });
  };
  const lid = (radius: number, along: number, way: 1 | -1, color: Rgb): Surface => ({
    points: ring(radius, along),
    facing: [frame.right[0] * way, 0, frame.right[2] * way],
    part: "plain",
    color,
  });
  const half = length / 2;
  return [
    ...drum(1.05, -half, half * 0.35, PAINT.drum),
    ...drum(0.75, half * 0.35, half, PAINT.steel),
    ...[-0.9, -0.45, 0, 0.3].flatMap((place) =>
      drum(1.1, half * place - 0.05, half * place + 0.05, PAINT.frame),
    ),
    lid(1.05, -half, -1, PAINT.steel),
    lid(1.05, half * 0.35, 1, PAINT.steel),
    lid(0.75, half, 1, PAINT.steel),
    ...[-0.7, 0, 0.8].flatMap((place) =>
      box(frame, [half * place, 0.25, 0], [0.5, 0.5, 1.7], PAINT.frame, ["bottom"]),
    ),
    ...box(frame, [-half * 0.4, 2.45, 0], [0.8, 0.35, 0.6], PAINT.steel, ["bottom"]),
    ...shadow(frame, [0, 0, 0], [length, 1.9], 0.6),
    ...block(frame, [0, 1.2, 0], [length, 2.4, 2]),
  ];
};

export const gantry = (from: Frame, length: number, height: number): Surface[] => [
  ...box(from, [0, height, 0], [length, 0.1, 1.4], PAINT.steel),
  ...[-0.66, 0.66].flatMap((side) =>
    railing(moveFrame(from, [0, height, side]), length),
  ),
  ...[-0.33, 0, 0.33].flatMap((place) =>
    [-0.55, 0.55].flatMap((side) =>
      [
        ...box(
          from,
          [place * length, height / 2, side],
          [0.14, height, 0.14],
          PAINT.frame,
          ["bottom"],
        ),
        ...block(from, [place * length, height / 2, side], [0.14, height, 0.14]),
      ],
    ),
  ),
];

export const controlDesk = (frame: Frame, width: number, variant: number): Surface[] => [
  ...box(frame, [0, 0.45, 0.35], [width, 0.9, 0.6], PAINT.steel, ["bottom", "back"]),
  ...box(frame, [0, 1.5, 0.12], [width, 0.9, 0.24], PAINT.frame, ["back"]),
  ...Array.from({ length: Math.floor(width / 0.7) }, (_, index) => {
    const side = (index + 0.5) * 0.7 - width / 2;
    const lit: Rgb = randomAt(variant, index) < 0.6 ? [0.3, 0.75, 0.6] : [0.95, 0.6, 0.25];
    return [
      ...glowing([panel(frame, [side, 1.55, 0.245], [0.5, 0.42], lit)], 0.75),
      ...[0, 1, 2, 3].flatMap((dot) =>
        glowing(
          [
            panel(
              frame,
              [side - 0.18 + dot * 0.12, 1.2, 0.245],
              [0.05, 0.05],
              randomAt(variant, index * 5 + dot) < 0.5 ? PAINT.alarm : PAINT.yellow,
            ),
          ],
          1,
        ),
      ),
      ...box(frame, [side, 0.94, 0.4], [0.4, 0.04, 0.2], PAINT.black),
    ];
  }).flat(),
  ...shadow(frame, [0, 0, 0.35], [width, 0.6], 0.6),
  ...block(frame, [0, 0.5, 0.33], [width, 1, 0.64]),
];

export const hoist = (frame: Frame): Surface[] =>
  box(frame, [0, 3.8, 0], [0.4, 0.4, 0.3], PAINT.yellow);

export const pump = (frame: Frame, height: number): Surface[] => [
  ...prism(frame, [0, 0, 0], 0.75, 0.9, 12, PAINT.drum),
  ...prism(frame, [0, 0.9, 0], 0.5, 0.5, 12, PAINT.steel, 0.3),
  ...ringed([0, 0, 0], 0.55, 4, (place) => [
    ...prism(frame, [place[0], 0.6, place[2]], 0.12, height - 0.6, 8, PAINT.rust),
    ...prism(frame, [place[0], 1.5, place[2]], 0.2, 0.1, 8, PAINT.yellow),
  ]),
  ...shadow(frame, [0, 0, 0], [1.4, 1.4], 0.6),
  ...post(frame, [0, 0, 0], 0.74, 2.4),
];
