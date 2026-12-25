import type { Vector } from "../../../space/types/vector.js";
import { UP } from "../../constants/directions.js";
import { PAINT } from "../../constants/paint.js";
import type { Frame, Surface } from "../../types/surface.js";
import { blob, glowing, prism, ringed } from "../shapes.js";
import { box, moveFrame, panel, pointIn, shadow, sheet } from "../solids.js";
import { railing } from "./maintenance.js";
import { block, post } from "../hulls.js";

export const cooler = (frame: Frame): Surface[] => [
  ...box(frame, [0, 0.55, 0], [1.3, 0.9, 0.85], PAINT.metal, ["bottom"]),
  ...box(frame, [0, 0.05, 0], [1.1, 0.1, 0.7], PAINT.frame),
  ...[0.3, 0.45, 0.6, 0.75].flatMap((height) => [
    panel(frame, [0, height, 0.43], [1.1, 0.05], PAINT.frame),
  ]),
  ...prism(frame, [0, 1, 0], 0.34, 0.05, 12, PAINT.frame),
  sheet(frame, [0, 1.06, 0], [0.5, 0.07], PAINT.metal),
  sheet(frame, [0, 1.062, 0], [0.07, 0.5], PAINT.metal),
  ...shadow(frame, [0, 0, 0], [1.3, 0.85], 0.6),
  ...block(frame, [0, 0.52, 0], [1.3, 1.04, 0.85]),
];

export const antenna = (frame: Frame, height: number): Surface[] => [
  ...box(frame, [0, height / 2, 0], [0.06, height, 0.06], PAINT.metal, ["bottom"]),
  ...[0.55, 0.7, 0.85].flatMap((level, index) =>
    box(frame, [0, height * level, 0], [1 - index * 0.25, 0.03, 0.03], PAINT.metal),
  ),
  ...glowing(blob(frame, [0, height, 0], [0.07, 0.07, 0.07], PAINT.alarm, 1, 0), 1),
  ...prism(frame, [0, 0, 0], 0.22, 0.08, 8, PAINT.frame),
];

export const vent = (frame: Frame): Surface[] => [
  ...prism(frame, [0, 0, 0], 0.2, 0.7, 10, PAINT.metal),
  ...prism(frame, [0, 0.72, 0], 0.34, 0.2, 10, PAINT.metal, 0.08),
  ...shadow(frame, [0, 0, 0], [0.35, 0.35], 0.5),
  ...post(frame, [0, 0, 0], 0.22, 0.9),
];

export const tank = (frame: Frame): Surface[] => [
  ...[-0.6, 0.6].flatMap((x) =>
    [-0.6, 0.6].flatMap((z) => box(frame, [x, 0.45, z], [0.1, 0.9, 0.1], PAINT.frame, ["bottom"])),
  ),
  ...prism(frame, [0, 0.9, 0], 0.95, 1.6, 14, PAINT.wood),
  ...[1.1, 1.7, 2.3].flatMap((level) => prism(frame, [0, level, 0], 0.97, 0.05, 14, PAINT.frame)),
  ...prism(frame, [0, 2.5, 0], 1.02, 0.55, 14, PAINT.frame, 0),
  ...shadow(frame, [0, 0, 0], [1.5, 1.5], 0.55),
  ...post(frame, [0, 0, 0], 0.92, 2.4),
];

export const skylight = (frame: Frame): Surface[] => [
  ...box(frame, [0, 0.2, 0], [1.8, 0.4, 1.2], PAINT.frame, ["bottom"]),
  ...glowing([sheet(frame, [0, 0.41, 0], [1.6, 1], [0.95, 0.85, 0.6])], 1),
  ...box(frame, [0, 0.42, 0], [0.05, 0.03, 1], PAINT.frame),
  ...box(frame, [0, 0.42, 0], [1.6, 0.03, 0.05], PAINT.frame),
  ...block(frame, [0, 0.22, 0], [1.8, 0.44, 1.2]),
];

export const helipadMark = (frame: Frame, radius: number): Surface[] => {
  const ring = (reach: number) =>
    Array.from({ length: 32 }, (_, index) => {
      const angle = (index / 32) * Math.PI * 2;
      return pointIn(frame, [Math.cos(angle) * reach, 0.012, Math.sin(angle) * reach]);
    });
  const [inner, outer] = [ring(radius - 0.35), ring(radius)];
  return [
    ...inner.flatMap((point, index): Surface[] => {
      const next = (index + 1) % 32;
      const [a, b, c] = [inner[next], outer[next], outer[index]];
      return a && b && c
        ? [{ points: [point, a, b, c], facing: UP, part: "plain", color: PAINT.yellow }]
        : [];
    }),
    sheet(frame, [-1.3, 0.014, 0], [0.6, 4.2], PAINT.white),
    sheet(frame, [1.3, 0.014, 0], [0.6, 4.2], PAINT.white),
    sheet(frame, [0, 0.014, 0], [2, 0.6], PAINT.white),
    ...ringed([0, 0, 0], radius + 0.7, 12, (place) => [
      ...prism(frame, place, 0.12, 0.1, 8, PAINT.frame),
      ...glowing(prism(frame, [place[0], 0.1, place[2]], 0.08, 0.08, 8, PAINT.alarm), 1),
    ]),
  ];
};

export const pergola = (frame: Frame, width: number, deep: number): Surface[] => {
  const table: Vector = [1.4, 0.75, 1.8];
  const posts = [-1, 1].flatMap((x) => [-1, 1].map((z) => [(x * width) / 2, (z * deep) / 2] as const));
  return [
    ...posts.flatMap(([x, z]) =>
      box(frame, [x, 1.3, z], [0.12, 2.6, 0.12], PAINT.wood, ["bottom"]),
    ),
    ...[-0.5, -0.25, 0, 0.25, 0.5].flatMap((place) =>
      box(frame, [0, 2.66, place * deep], [width + 0.4, 0.1, 0.1], PAINT.wood),
    ),
    ...[-0.4, -0.2, 0, 0.2, 0.4].flatMap((place) => [
      ...box(frame, [place * width, 2.5, 0], [0.02, 0.24, 0.02], PAINT.black),
      ...glowing(blob(frame, [place * width, 2.34, 0], [0.08, 0.09, 0.08], PAINT.bulb, 1, 0), 1),
    ]),
    ...box(frame, [0, 0.72, 0], [1.4, 0.05, 0.8], PAINT.wood),
    ...box(frame, [0, 0.35, 0], [0.12, 0.7, 0.12], PAINT.frame, ["bottom"]),
    ...[-0.75, 0.75].flatMap((side) =>
      box(frame, [0, 0.42, side], [1.4, 0.06, 0.34], PAINT.wood),
    ),
    ...shadow(frame, [0, 0, 0], [1.4, 1.6], 0.5),
    ...block(frame, [0, table[1] / 2, 0], table),
    ...posts.flatMap(([x, z]) => post(frame, [x, 0, z], 0.07, 2.4)),
  ];
};
