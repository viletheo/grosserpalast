import { BRONZE, FROST, GLASS, IRON, STEEL, WATER } from "../../constants/paints.js";
import type { Frame, Look, Rgb, Surface } from "../../types/surface.js";
import { block, post } from "../hulls.js";
import { glowing, prism } from "../shapes.js";
import { box, panel, shadow, sheet } from "../solids.js";

export const vessel = (f: Frame, color: Rgb, height: number, variant: number): Surface[] => [
  ...prism(f, [0, 0, 0.92], 0.88, 0.23, 10, IRON),
  ...prism(f, [0, 0.23, 0.92], 0.75, height - 0.55, 12, STEEL),
  ...prism(f, [0, height - 0.32, 0.92], 0.76, 0.31, 12, color, 0.36),
  ...[0.3, height * 0.62, height - 0.42].flatMap((y) =>
    prism(f, [0, y, 0.92], 0.78, 0.1, 12, BRONZE)),
  ...box(f, [0, 1.34, 1.71], [0.53, 0.79, 0.14], IRON),
  ...glowing([panel(f, [0, 1.52, 1.79], [0.36, 0.26], color)], 0.95),
  ...[0, 1, 2, 3].flatMap((i) =>
    glowing([panel(f, [(i - 1.5) * 0.096, 1.14, 1.79], [0.055, 0.14], i === variant % 4 ? WATER : BRONZE)], 0.8)),
  ...post(f, [0, 0, 0.92], 0.8, height),
  ...shadow(f, [0, 0, 0.92], [1.58, 1.58]),
];

export const basin = (f: Frame, rim: Look, frost: boolean): Surface[] => [
  ...box(f, [0, 0.24, 1.6], [3.9, 0.48, 3.2], rim, ["bottom"]),
  ...[-1, 1].flatMap((n) => [
    ...box(f, [n * 1.83, 0.57, 1.6], [0.24, 0.2, 3.2], rim),
    ...box(f, [0, 0.57, 1.6 + 1.48 * n], [3.43, 0.2, 0.24], rim),
  ]),
  sheet(f, [0, 0.485, 1.6], [3.42, 2.72], frost ? GLASS : WATER),
  { ...sheet(f, [0, 0.561, 1.6], [3.42, 2.72], FROST), alphas: frost ? [0.42, 0.73, 0.37, 0.58] : [0.04, 0.27, 0.12, 0.25] },
  ...[0.8, 1.35, 1.98, 2.35].map((z, i) => ({
    ...sheet(f, [Math.sin(i) * 0.56, 0.565, z], [0.64 + i * 0.22, 0.06], FROST), alphas: [0, 0.49, 0, 0.6],
  })),
  ...shadow(f, [0, 0, 1.6], [3.86, 3.13]),
  ...block(f, [0, 0.34, 1.6], [3.91, 0.68, 3.2]),
];

export const formation = (f: Frame, height: number, rock: Look, edge: Rgb, variant: number): Surface[] => [
  ...prism(f, [0, -0.1, 0], 0.61, 0.65, 7, rock, 0.43),
  ...prism(f, [0, 0.38, 0], 0.44, height * 0.65, 7, rock, 0.16),
  ...prism(f, [0, height + 0.02, 0], 0.66, -height * 0.51, 7, rock, 0.12),
  ...[-1, 1].flatMap((s) => [
    ...prism(f, [s * 0.38, 0, 0.21], 0.21, (0.23 + variant * 0.02) * height, 5, edge, 0.02),
    ...prism(f, [s * 0.54, height, 0.2], 0.17, -height * (0.17 + variant * 0.015), 6, edge, 0),
  ]),
  ...shadow(f, [0, 0, 0], [1.18, 1]),
  ...post(f, [0, 0, 0], 0.48, height),
];

export const teeth = (f: Frame, height: number, rock: Look, edge: Rgb, variant: number): Surface[] =>
  [-1, 0, 1].flatMap((n) =>
    prism(f, [n * 0.29, height, 0.32], 0.24, -0.52 - 0.19 * n - 0.05 * variant, 5, n ? rock : edge, 0.01),
  );

export const spring = (f: Frame, rock: Look, frozen: boolean, height: number): Surface[] => {
  const rim = frozen ? FROST : rock;
  const rain = Array.from({ length: 11 }, (_, i) => {
    const x = (i - 5) * 0.17;
    const z = 0.94 + 0.14 * Math.cos(i * 5);
    return frozen
      ? prism(f, [x, height, z], 0.19, -height + 0.26, 6, FROST, 0.08)
      : [{ ...panel(f, [x, height / 2 + 0.18, z], [0.24, height - 0.3], i % 4 ? WATER : FROST),
           alphas: [0.36, 0.67, 0.88, 0.96], glow: 0.7 }];
  });
  const edge = Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6;
    const z = 2 + Math.cos(a) * 1.62;
    const x = Math.sin(a) * 1.76;
    const high = 0.45 + Math.abs(Math.sin(i * 5)) * 0.26;
    return [
      ...prism(f, [x, -0.06, z], 0.64, high, 6, rock, 0.48),
      ...prism(f, [x, high - 0.08, z], 0.49, 0.12, 6, rim, 0.37),
      ...shadow(f, [x, 0, z], [0.83, 0.76], 0.4),
    ];
  });
  return [
    ...prism(f, [0, 0, 2], 1.75, 0.34, 12, frozen ? GLASS : WATER),
    ...prism(f, [0, 0.36, 2], 1.61, 0.01, 12, frozen ? FROST : WATER).map((surface) => ({
      ...surface, glow: 0.93, alphas: surface.points.map((_, i) => i % 3 ? 0.81 : 0.24),
    })),
    ...edge.flat(),
    ...post(f, [0, 0, 2], 2.12, 0.59),
    ...(height ? [
      ...prism(f, [0, 0, 0.54], 0.78, height, 7, rock, 0.92),
      ...prism(f, [0, height - 0.52, 0.78], 1.14, 0.68, 7, rim, 1.27),
      ...rain.flat(),
      ...post(f, [0, 0, 0.67], 1.06, height),
    ] : []),
  ];
};
