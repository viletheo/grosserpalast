import { DOWN } from "../constants/directions.js";
import { GEOMETRY } from "../constants/geometry.js";
import { PAINT } from "../constants/paint.js";
import type { Fixture } from "../types/fitting.js";
import type { Frame, Rgb, Surface } from "../types/surface.js";
import { randomAt } from "./random.js";
import { glowing, prism, strut } from "./shapes.js";
import { box, moveFrame, pointIn, turnFrame } from "./solids.js";

export const brightest = (tint: Rgb): Rgb => {
  const top = Math.max(...tint);
  return [tint[0] / top, tint[1] / top, tint[2] / top];
};

export const lightPanel = (
  frame: Frame,
  height: number,
  tint: Rgb,
  slope: number,
): Surface[] => {
  const half = GEOMETRY.fixture / 2;
  const ring = (reach: number) =>
    [
      [-reach, -reach],
      [reach, -reach],
      [reach, reach],
      [-reach, reach],
    ].map(([side = 0, along = 0]) => pointIn(frame, [side, height - 0.03 + along * slope, along]));
  const [glass, rim] = [ring(half - 0.05), ring(half)];
  return [
    { points: glass, facing: DOWN, part: "plain", color: brightest(tint), glow: 1 },
    ...rim.flatMap((outer, index): Surface[] => {
      const next = (index + 1) % 4;
      const [a, b, c] = [rim[next], glass[next], glass[index]];
      return a && b && c
        ? [{ points: [outer, a, b, c], facing: DOWN, part: "plain", color: PAINT.frame, glow: 0.9 }]
        : [];
    }),
  ];
};

export const hangingLight = (
  frame: Frame,
  fixture: Fixture,
  lamp: Rgb,
  height: number,
  variant: number,
): Surface[] => {
  const tint = brightest(lamp);
  if (fixture === "cage") {
    return [
      ...box(frame, [0, height - 0.05, 0], [0.5, 0.1, 0.24], PAINT.frame),
      ...glowing(box(frame, [0, height - 0.17, 0], [0.38, 0.14, 0.13], tint, ["top"]), 1),
      ...[-0.13, 0, 0.13].flatMap((side) =>
        box(frame, [side, height - 0.17, 0], [0.018, 0.17, 0.18], PAINT.black),
      ),
    ];
  }
  if (fixture === "bulbs") {
    const sag = (side: number) => height - 0.42 - 0.22 * (1 - (side / 2) ** 2);
    return [-1.6, -0.8, 0, 0.8, 1.6].flatMap((side) => [
      ...box(frame, [side, sag(side) + 0.13, 0], [0.82, 0.015, 0.015], PAINT.black),
      ...glowing(box(frame, [side, sag(side), 0], [0.09, 0.13, 0.09], PAINT.bulb), 1),
    ]);
  }
  if (fixture !== "crystals") return [];
  return Array.from({ length: 6 }, (_, index) => {
    const at = (part: number) => randomAt(variant, index * 4 + part);
    const color = at(0) < 0.65 ? PAINT.crystal : PAINT.amethyst;
    const place = turnFrame(
      moveFrame(frame, [(at(1) - 0.5) * 0.9, 0, (at(2) - 0.5) * 0.9]),
      at(3) * 3,
    );
    const long = 0.35 + at(3) * 0.65;
    return glowing(prism(place, [0, height, 0], 0.07 + at(0) * 0.07, -long, 5, color, 0), 0.95);
  }).flat();
};

export const deadLamp = (frame: Frame, height: number): Surface[] => {
  const hang = (across: number, along: number, low: number) =>
    pointIn(frame, [across, height - low, along]);
  return [
    {
      points: [
        hang(-0.45, -0.45, 0.04),
        hang(0.45, -0.45, 0.04),
        hang(0.4, 0.3, 0.7),
        hang(-0.5, 0.36, 0.55),
      ],
      facing: DOWN,
      part: "plain",
      color: [0.42, 0.44, 0.48],
    },
    ...strut(hang(0.4, 0.3, 0.7), hang(0.45, 0.45, 0), 0.02, [0.05, 0.05, 0.06]),
    ...strut(hang(-0.5, 0.36, 0.55), hang(-0.45, 0.45, 0), 0.02, [0.05, 0.05, 0.06]),
  ];
};

export const lantern = (frame: Frame, height: number): Surface[] => {
  const low = 2.35;
  return [
    ...strut(pointIn(frame, [0, height, 0]), pointIn(frame, [0, low, 0]), 0.02, [0.06, 0.05, 0.05]),
    ...box(frame, [0, low, 0], [0.16, 0.04, 0.16], [0.13, 0.12, 0.12]),
    ...glowing(box(frame, [0, low - 0.12, 0], [0.11, 0.18, 0.11], [1, 0.78, 0.42]), 1),
    ...box(frame, [0, low - 0.23, 0], [0.16, 0.04, 0.16], [0.13, 0.12, 0.12]),
  ];
};
