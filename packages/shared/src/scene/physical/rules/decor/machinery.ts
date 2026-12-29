import { BRONZE, IRON, IVORY, OAK, STEEL } from "../../constants/paints.js";
import type { Frame, Look, Rgb, Surface } from "../../types/surface.js";
import { block, post } from "../hulls.js";
import { prism, strut } from "../shapes.js";
import { box, moveFrame, pointIn, shadow } from "../solids.js";

export const fountain = (f: Frame, stone: Look): Surface[] => [
  ...prism(f, [0, 0, 0], 1.68, 0.22, 12, stone),
  ...prism(f, [0, 0.22, 0], 1.3, 0.44, 12, stone, 1.47),
  ...prism(f, [0, 0.66, 0], 1.3, 0.03, 12, IRON),
  ...prism(f, [0, 0.66, 0], 0.43, 0.91, 8, IVORY, 0.23),
  ...prism(f, [0, 1.53, 0], 0.37, 0.36, 12, stone, 0.98),
  ...prism(f, [0, 1.89, 0], 0.16, 0.48, 8, BRONZE, 0.08),
  ...post(f, [0, 0, 0], 1.52, 0.67),
  ...post(f, [0, 0.67, 0], 0.48, 1.65),
  ...shadow(f, [0, 0, 0], [2.89, 2.89]),
];

export const wheel = (f: Frame, color: Rgb): Surface[] => {
  const seat = (angle: number) => pointIn(f, [Math.cos(angle) * 1.41, 1.7 + 1.41 * Math.sin(angle), 0.79]);
  const axle = pointIn(f, [0, 1.7, 0.79]);
  return [
    ...box(f, [0, 0.18, 0.69], [3.52, 0.36, 1.35], OAK),
    ...box(f, [0, 1.05, 0.47], [0.35, 1.92, 0.47], OAK),
    ...box(f, [0, 1.7, 0.81], [0.52, 0.52, 0.85], BRONZE),
    ...Array.from({ length: 12 }, (_, i) => [
      ...strut(seat(i * Math.PI / 6), seat((i + 1) * Math.PI / 6), 0.19, color),
      ...strut(seat(i * Math.PI / 6), axle, 0.105, IRON),
    ]).flat(),
    ...block(f, [0, 1.54, 0.78], [2.96, 3.08, 0.84]),
    ...shadow(f, [0, 0, 0.78], [3.52, 1.22]),
  ];
};

export const crates = (f: Frame, metal: boolean): Surface[] =>
  [-0.69, 0.69, 0.69].flatMap((x, i) => {
    const base = moveFrame(f, [x, i === 2 ? 1.16 : 0, 0.81]);
    return [
      ...box(base, [0, 0.57, 0], [1.28, 1.14, 1.21], metal ? STEEL : OAK),
      ...[-0.41, 0.41].flatMap((side) =>
        box(base, [side, 0.58, 0], [0.08, 1.16, 1.25], IRON)),
      ...box(base, [0, 0.76, 0.62], [0.48, 0.21, 0.04], IVORY),
      ...block(base, [0, 0.58, 0], [1.31, 1.16, 1.26]),
      ...(i !== 2 ? shadow(base, [0, 0, 0], [1.28, 1.22]) : []),
    ];
  });
