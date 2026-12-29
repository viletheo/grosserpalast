import { AMBER, GLASS, IRON, IVORY, OAK, SNOW } from "../../constants/paints.js";
import type { Frame, Look, Rgb, Surface } from "../../types/surface.js";
import { block } from "../hulls.js";
import { blade, glowing } from "../shapes.js";
import { box, panel, pointIn, turnFrame } from "../solids.js";

export const frontages = (f: Frame, levels: number, width: number, wall: Look, trim: Rgb, snow: boolean): Surface[] => {
  const low = levels === 1;
  const half = width / 2;
  const height = levels * 3.05;
  const edge = half + 0.02;
  const sides = [0, 1, 2, 3].flatMap((n) => {
    const face = turnFrame(f, n * Math.PI / 2);
    const opening = (x: number, y: number, w: number, h: number, lit: boolean) => [
      panel(face, [x, y, edge], [w + 0.18, h + 0.23], IRON),
      ...glowing([panel(face, [x, y, edge + 0.03], [w, h], lit ? AMBER : GLASS)], lit ? 0.96 : 0.83),
      panel(face, [x, y, edge + 0.05], [0.07, h], IRON),
      panel(face, [x, y + 0.29, edge + 0.06], [w, 0.055], IRON),
      panel(face, [x, y - h / 2 - 0.09, edge + 0.04], [w + 0.31, 0.14], IVORY),
    ];
    return [
      ...[-1, 1].flatMap((s) =>
        opening(half * s * 0.58, 1.49, width * (low ? 0.21 : 0.29), low ? 1.24 : 1.79, n !== 2)),
      panel(face, [0, 1.05, edge], [1.36, 2.1], IRON),
      panel(face, [0, 1.04, edge + 0.02], [1.14, 2.06], OAK),
      ...glowing([panel(face, [0, 1.57, edge + 0.04], [0.85, 0.7], AMBER)], 0.86),
      ...Array.from({ length: levels - 1 }, (_, floor) =>
        [-1, 0, 1].flatMap((col) =>
          opening(col * width * 0.31, 4.57 + floor * 3.05, width * 0.171, 1.51, (floor + n + col + 2) % 4 === 0)),
      ).flat(),
      ...(n === 0 ? [
        ...box(face, [0, 2.58, half + 0.41], [width * 0.93, 0.22, 0.96], snow ? SNOW : trim),
        ...Array.from({ length: 13 }, (_, i) =>
          box(face, [(i - 6) * width * 0.071, 2.37, half + 0.84], [width * 0.071, 0.23, 0.08], i % 2 ? IVORY : trim),
        ).flat(),
      ] : []),
    ];
  });
  const roof = (s: number) => blade([
    pointIn(f, [s * (half + 0.34), height - 0.03, -half - 0.34]),
    pointIn(f, [s * (half + 0.34), height - 0.03, half + 0.34]),
    pointIn(f, [0, height + 1.87, half + 0.34]),
    pointIn(f, [0, height + 1.87, -half - 0.34]),
  ], snow ? SNOW : OAK);
  return [
    ...box(f, [0, height / 2 - 1, 0], [width, height + 2, width], wall, ["bottom"]),
    ...box(f, [0, -0.91, 0], [width + 0.12, 2.15, width + 0.12], IRON),
    ...box(f, [0, height - 0.11, 0], [width + 0.49, 0.28, width + 0.49], snow ? SNOW : IVORY),
    ...box(f, [-half * 0.61, height + 0.76, -half * 0.52], [0.81, 2.26, 0.9], wall),
    ...(low ? [-1, 1].flatMap((s) => [
      ...roof(s),
      ...blade([
        pointIn(f, [half, height, s * half]), pointIn(f, [-half, height, s * half]),
        pointIn(f, [0, height + 1.85, s * half]),
      ], wall),
    ]) : [1, levels - 1].flatMap((n) =>
      box(f, [0, n * 3.05, 0], [width + 0.29, 0.18, width + 0.29], IVORY))),
    ...sides,
    ...block(f, [0, height / 2 - 1, 0], [width + 0.08, height + 2, width + 0.08]),
  ];
};
