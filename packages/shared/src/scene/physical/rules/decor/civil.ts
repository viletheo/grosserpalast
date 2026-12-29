import { AMBER, BRONZE, GLASS, IRON, IVORY, OAK, SNOW, STEEL } from "../../constants/paints.js";
import type { Frame, Paint, Rgb, Surface } from "../../types/surface.js";
import { block } from "../hulls.js";
import { glowing } from "../shapes.js";
import { box, panel, shadow } from "../solids.js";

export const bench = (f: Frame, paint: Paint, snow: boolean): Surface[] => [
  ...[-0.75, 0.75].flatMap((x) => [
    ...box(f, [x, 0.23, 0.49], [0.13, 0.46, 0.53], IRON),
    ...box(f, [x, 0.65, 0.25], [0.09, 0.64, 0.11], IRON),
  ]),
  ...[0.38, 0.56, 0.74].flatMap((z) => box(f, [0, 0.47, z], [1.98, 0.081, 0.16], paint)),
  ...[0.68, 0.89].flatMap((y) => box(f, [0, y, 0.32], [1.98, 0.18, 0.07], paint)),
  ...(snow ? box(f, [0.45, 0.545, 0.54], [1, 0.075, 0.48], SNOW) : []),
  ...shadow(f, [0, 0, 0.48], [1.9, 0.64]),
  ...block(f, [0, 0.26, 0.53], [1.96, 0.52, 0.59]),
  ...block(f, [0, 0.74, 0.3], [1.96, 0.48, 0.13]),
];

export const paling = (f: Frame, width: number, color: Rgb, snow: boolean): Surface[] => {
  const count = Math.max(3, Math.floor(width / 0.26));
  return [
    ...[0.28, 0.76].flatMap((y) => box(f, [0, y, 0.19], [width, 0.12, 0.09], OAK)),
    ...Array.from({ length: count }, (_, i) =>
      box(f, [width * ((i + 0.5) / count - 0.5), 0.48, 0.27], [0.16, 0.96, 0.07], color),
    ).flat(),
    ...(snow ? box(f, [0, 0.994, 0.24], [width, 0.08, 0.17], SNOW) : []),
    ...shadow(f, [0, 0, 0.23], [width, 0.18]),
    ...block(f, [0, 0.48, 0.24], [width, 0.96, 0.16]),
  ];
};

export const shelter = (f: Frame, color: Rgb, snow: boolean): Surface[] => [
  ...[-1.53, 1.53].flatMap((x) => [0.22, 1.95].flatMap((z) => [
    ...box(f, [x, 1.38, z], [0.14, 2.76, 0.14], OAK),
    ...box(f, [x, 0.22, z], [0.26, 0.44, 0.26], IRON),
    ...block(f, [x, 1.38, z], [0.21, 2.76, 0.21]),
  ])),
  ...box(f, [0, 2.71, 1.09], [3.6, 0.2, 2.16], color),
  ...box(f, [0, 2.87, 1.09], [3.37, 0.12, 1.92], snow ? SNOW : STEEL),
  ...glowing(box(f, [0, 2.59, 1.09], [1.72, 0.06, 0.24], AMBER), 0.86),
  ...block(f, [0, 2.72, 1.09], [3.6, 0.24, 2.16]),
  ...shadow(f, [0, 0, 1.09], [3.22, 2.05], 0.3),
  ...bench(f, OAK, false),
];

export const booth = (f: Frame, width: number, color: Rgb, snow: boolean, variant: number): Surface[] => [
  ...box(f, [0, 1.29, 0.65], [width, 2.58, 1.3], OAK),
  panel(f, [0, 1.64, 1.31], [width - 0.24, 1.35], IRON),
  ...glowing([panel(f, [0, 1.64, 1.325], [width - 0.4, 1.2], variant % 3 ? AMBER : GLASS)], 0.6),
  ...[-1, 0, 1].flatMap((i) => box(f, [width * i * 0.27, 1.64, 1.36], [0.065, 1.3, 0.07], color)),
  ...box(f, [0, 1.03, 1.43], [width, 0.11, 0.34], IVORY),
  ...box(f, [0, 2.54, 0.92], [width + 0.16, 0.19, 1.84], snow ? SNOW : color),
  ...Array.from({ length: 9 }, (_, i) =>
    box(f, [width * (i - 4) / 9, 2.35, 1.79], [width / 9, 0.24, 0.08], i % 2 ? IVORY : color),
  ).flat(),
  ...glowing(box(f, [0, 2.88, 0.82], [0.47, 0.49, 0.28], BRONZE), 0.62),
  ...block(f, [0, 1.3, 0.69], [width, 2.6, 1.38]),
  ...shadow(f, [0, 0, 0.9], [width, 1.72]),
];

export const shutter = (f: Frame, color: Rgb, variant: number): Surface[] => [
  ...box(f, [0, 1.29, 0.15], [2.28, 2.58, 0.29], IRON),
  ...[-1, 1].flatMap((n) => [
    ...box(f, [n * 0.51, 1.15, 0.31], [0.99, 2.3, 0.13], STEEL),
    panel(f, [n * 0.51, 1.66, 0.39], [0.68, 0.52], GLASS),
    ...box(f, [n * 0.16, 1.13, 0.42], [0.05, 0.32, 0.12], BRONZE),
  ]),
  ...glowing([panel(f, [0, 2.43, 0.31], [0.51 + 0.09 * variant, 0.11], color)], 0.9),
  ...block(f, [0, 1.29, 0.2], [2.28, 2.58, 0.4]),
  ...shadow(f, [0, 0, 0.25], [2.2, 0.4]),
];
