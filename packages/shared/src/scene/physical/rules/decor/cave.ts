import { raise } from "../../../space/rules/vector.js";
import { UP } from "../../constants/directions.js";
import { PAINT } from "../../constants/paint.js";
import type { Frame, Rgb, Surface } from "../../types/surface.js";
import { boulder, stone } from "../plants.js";
import { randomAt } from "../random.js";
import { blob, glowing, prism, spike, strut } from "../shapes.js";
import { moveFrame, pointIn, turnFrame } from "../solids.js";
import { post } from "../hulls.js";

export const stalagmite = (frame: Frame, tall: number, variant: number): Surface[] =>
  [0, 1, 2].flatMap((index) => {
    const at = (part: number) => randomAt(variant, index * 3 + part);
    const place = moveFrame(frame, [(at(0) - 0.5) * 0.6, 0, (at(1) - 0.5) * 0.5]);
    return prism(place, [0, 0, 0], 0.13 + at(2) * 0.13, tall * (0.45 + at(0) * 0.55), 6, stone(PAINT.limestone), 0);
  });

export const stalactite = (frame: Frame, height: number, variant: number): Surface[] =>
  [0, 1].flatMap((index) => {
    const at = (part: number) => randomAt(variant, index * 3 + part + 20);
    const place = moveFrame(frame, [(at(0) - 0.5) * 0.7, 0, (at(1) - 0.5) * 0.7]);
    return prism(place, [0, height, 0], 0.12 + at(2) * 0.1, -(0.4 + at(0) * 0.6), 6, stone(PAINT.limestone), 0);
  });

export const crystals = (frame: Frame, variant: number): Surface[] =>
  [0, 1, 2, 3].flatMap((index) => {
    const at = (part: number) => randomAt(variant, index * 3 + part + 40);
    const place = turnFrame(
      moveFrame(frame, [(at(0) - 0.5) * 0.45, 0, (at(1) - 0.5) * 0.4]),
      at(2) * 3,
    );
    const color = at(2) < 0.6 ? PAINT.crystal : PAINT.amethyst;
    return glowing(prism(place, [0, 0, 0], 0.06 + at(1) * 0.06, 0.3 + at(0) * 0.55, 5, color, 0), 0.9);
  });

export const mushrooms = (frame: Frame, variant: number): Surface[] =>
  [0, 1, 2].flatMap((index) => {
    const at = (part: number) => randomAt(variant, index * 3 + part + 60);
    const place = moveFrame(frame, [(at(0) - 0.5) * 0.5, 0, (at(1) - 0.5) * 0.4]);
    const tall = 0.15 + at(2) * 0.25;
    return [
      ...prism(place, [0, 0, 0], 0.03, tall, 5, PAINT.label),
      ...glowing(blob(place, [0, tall, 0], [0.12, 0.06, 0.12], PAINT.amethyst, variant + index, 0.1), 0.8),
    ];
  });

export const pool = (frame: Frame, size: number, variant: number): Surface[] => {
  const shore = (index: number, reach: number) => {
    const angle = (index / 24) * Math.PI * 2;
    const far = size * reach * (0.86 + 0.14 * Math.sin(angle * 3 + (variant % 7)));
    return pointIn(frame, [Math.cos(angle) * far, 0.012, Math.sin(angle) * far * 0.75]);
  };
  const rings: readonly (readonly [number, number, Rgb])[] = [
    [0, 0.78, [0.1, 0.4, 0.5]],
    [0.78, 1, [0.2, 0.62, 0.68]],
  ];
  return rings.flatMap(([inner, outer, color]) =>
    Array.from({ length: 24 }, (_, index): Surface => ({
      points: [
        ...(inner === 0
          ? [pointIn(frame, [0, 0.012, 0])]
          : [shore(index + 1, inner), shore(index, inner)]),
        shore(index, outer),
        shore(index + 1, outer),
      ],
      facing: UP,
      part: "plain",
      color,
      glow: 0.8,
    })),
  );
};

export const pillar = (frame: Frame, height: number, variant: number): Surface[] => [
  ...prism(frame, [0, 0, 0], 0.95, height * 0.4, 9, stone(PAINT.limestone), 0.5),
  ...prism(frame, [0, height * 0.4, 0], 0.5, height * 0.65, 9, stone(PAINT.limestone), 1.05),
  ...boulder(moveFrame(frame, [0.9, 0, 0.3]), 0.42, PAINT.limestone, variant),
  ...boulder(moveFrame(frame, [-0.7, 0, 0.7]), 0.34, PAINT.limestone, variant + 1),
  ...post(frame, [0, 0, 0], 0.75, 2.4),
];

export const giantCrystals = (frame: Frame, tall: number, variant: number): Surface[] => [
  ...(tall > 1.5 ? post(frame, [0, 0, 0], 0.5, 1.6) : []),
  ...Array.from({ length: 8 }, (_, index) => {
    const at = (part: number) => randomAt(variant, index * 3 + part + 80);
    const angle = (index / 8) * Math.PI * 2;
    const lean = index === 0 ? 0 : 0.35 + at(0) * 0.45;
    const long = tall * (index === 0 ? 1 : 0.45 + at(1) * 0.4);
    const base = pointIn(frame, [Math.cos(angle) * 0.35, 0, Math.sin(angle) * 0.35]);
    const tip = pointIn(frame, [
      Math.cos(angle) * (0.35 + lean * long),
      long,
      Math.sin(angle) * (0.35 + lean * long),
    ]);
    const color = index % 3 === 0 ? PAINT.amethyst : PAINT.crystal;
    const wide = 0.2 + at(2) * 0.16;
    return glowing(spike(base, tip, wide, color), 0.7 + at(1) * 0.25);
  }).flat(),
];

export const mineProp = (left: Frame, right: Frame, height: number): Surface[] => {
  const [a, b] = [pointIn(left, [0, 0, 0.45]), pointIn(right, [0, 0, 0.45])];
  return [
    ...strut(a, raise(a, height), 0.2, stone(PAINT.crate)),
    ...strut(b, raise(b, height), 0.2, stone(PAINT.crate)),
    ...strut(raise(a, height), raise(b, height), 0.24, stone(PAINT.crate)),
  ];
};
