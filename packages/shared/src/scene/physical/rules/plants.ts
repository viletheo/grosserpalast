import type { Vector } from "../../space/types/vector.js";
import { PAINT } from "../constants/paint.js";
import type { Frame, Look, Rgb, Surface } from "../types/surface.js";
import { randomAt } from "./random.js";
import { blade, blob, prism, ringed, strut } from "./shapes.js";
import { box, moveFrame, pointIn, shadow, turnFrame } from "./solids.js";
import { block, post } from "./hulls.js";

export const foliage = (color: Rgb): Look => ({ part: "leaves", color, scale: 1.5 });

export const stone = (color: Rgb): Look => ({ part: "rock", color, scale: 1.8 });

export const bark: Look = { part: "rock", color: PAINT.bark, scale: 0.9 };

export const tree = (frame: Frame, height: number, crown: number, variant: number): Surface[] => {
  const at = (part: number) => randomAt(variant, part);
  const green: Rgb = at(2) < 0.5 ? PAINT.leaf : PAINT.fern;
  const thick = 0.1 + height * 0.022;
  const deep = Math.min(crown * 0.75, height * 0.2);
  const top = height - deep * 1.1;
  return [
    ...prism(frame, [0, 0, 0], thick, top, 7, bark, thick * 0.55),
    ...[0, 1, 2, 3, 4].flatMap((index) => {
      const angle = ((index + at(3)) / 4) * Math.PI * 2;
      const away = index === 4 ? 0 : crown * 0.5;
      const place: Vector = [
        Math.cos(angle) * away,
        index === 4 ? top : top - deep * (0.5 + at(index + 8) * 0.8),
        Math.sin(angle) * away,
      ];
      return blob(
        frame,
        place,
        [crown * 0.68, deep, crown * 0.68],
        foliage(green),
        variant + index * 11,
        0.45,
      );
    }),
    ...shadow(frame, [0, 0, 0], [crown, crown], 0.4),
    ...post(frame, [0, 0, 0], thick, 2.4),
  ];
};

export const ancientTree = (frame: Frame, variant: number): Surface[] => [
  ...prism(frame, [0, 0, 0], 1.05, 1.4, 10, bark, 0.72),
  ...prism(frame, [0, 1.4, 0], 0.72, 3.4, 10, bark, 0.5),
  ...ringed([0, 0, 0], 1, 6, (place, index) =>
    strut(
      pointIn(frame, [place[0] * 0.5, 0.9, place[2] * 0.5]),
      pointIn(frame, [place[0] * (1.7 + (index % 2) * 0.5), 0.02, place[2] * 1.9]),
      0.34,
      bark,
    ),
  ),
  ...ringed([0, 0, 0], 2.1, 7, (place, index) => [
    ...strut(
      pointIn(frame, [0, 3.6, 0]),
      pointIn(frame, [place[0], 5.2, place[2]]),
      0.24,
      bark,
    ),
    ...blob(
      frame,
      [place[0], 5.5 + (index % 2) * 0.35, place[2]],
      [1.5, 0.95, 1.5],
      foliage(index % 2 === 0 ? PAINT.leaf : PAINT.fern),
      variant + index * 7,
      0.4,
    ),
  ]),
  ...blob(frame, [0, 6.1, 0], [1.9, 1.05, 1.9], foliage(PAINT.leaf), variant + 90, 0.35),
  ...shadow(frame, [0, 0, 0], [4, 4], 0.4),
  ...post(frame, [0, 0, 0], 0.95, 2.4),
];

export const pine = (frame: Frame, height: number, reach = 0.85): Surface[] => [
  ...prism(frame, [0, 0, 0], 0.06 + height * 0.02, height * 0.4, 6, bark, 0.09),
  ...[0, 1, 2, 3].flatMap((tier) =>
    prism(
      frame,
      [0, height * (0.18 + tier * 0.19), 0],
      reach * (1 - tier * 0.21),
      height * 0.25,
      8,
      foliage(PAINT.fern),
      0.04,
    ),
  ),
  ...shadow(frame, [0, 0, 0], [reach, reach], 0.42),
  ...post(frame, [0, 0, 0], 0.06 + height * 0.02, 2.4),
];

export const palm = (frame: Frame, height: number, variant: number): Surface[] => {
  const lean = (randomAt(variant, 0) - 0.5) * 1.2;
  const trunk = (t: number): Vector => pointIn(frame, [lean * t * t, height * t, lean * 0.4 * t * t]);
  const top = trunk(1);
  return [
    ...[0, 1, 2, 3, 4].flatMap((step) =>
      strut(trunk(step / 5), trunk((step + 1.05) / 5), 0.3 - step * 0.03, bark),
    ),
    ...Array.from({ length: 10 }, (_, index) => {
      const angle = ((index + randomAt(variant, index + 3) * 0.6) / 10) * Math.PI * 2;
      const [x, z] = [Math.cos(angle), Math.sin(angle)];
      const reach = 1.5 + randomAt(variant, index + 20) * 0.5;
      const rib = (t: number): Vector => [
        top[0] + x * reach * t,
        top[1] + 0.35 * Math.sin(t * 2.4) - 1.1 * t * t * t,
        top[2] + z * reach * t,
      ];
      const wide = (t: number) => 0.3 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12));
      return [0, 1, 2].flatMap((step) => {
        const [from, to] = [step / 3, (step + 1) / 3];
        const edge = (t: number, side: number): Vector => {
          const [px, py, pz] = rib(t);
          return [px - z * side * wide(t), py - 0.06, pz + x * side * wide(t)];
        };
        return [-1, 1].flatMap((side) =>
          blade([rib(from), rib(to), edge(to, side), edge(from, side)], foliage(PAINT.fern)),
        );
      });
    }).flat(),
    ...shadow(frame, [0, 0, 0], [1.2, 1.2], 0.35),
    ...post(frame, [0, 0, 0], 0.18, 2.4),
  ];
};

export const bush = (frame: Frame, size: number, variant: number): Surface[] => [
  ...blob(frame, [0, size * 0.45, 0], [size, size * 0.6, size * 0.85], foliage(PAINT.leaf), variant, 0.5),
  ...shadow(frame, [0, 0, 0], [size, size], 0.35),
];

export const boulder = (frame: Frame, size: number, color: Rgb, variant: number): Surface[] => [
  ...blob(frame, [0, size * 0.32, 0], [size, size * 0.7, size * 0.8], stone(color), variant, 0.7),
  ...shadow(frame, [0, 0, 0], [size * 1.2, size], 0.45),
];

export const tuft = (frame: Frame, variant: number): Surface[] =>
  [0, 1, 2, 3].flatMap((index) => {
    const lean = moveFrame(frame, [
      (randomAt(variant, index) - 0.5) * 0.25,
      0,
      (randomAt(variant, index + 5) - 0.5) * 0.25,
    ]);
    return prism(lean, [0, 0, 0], 0.035, 0.18 + randomAt(variant, index + 9) * 0.2, 3, PAINT.leaf, 0);
  });

export const flower = (frame: Frame, variant: number): Surface[] => {
  const colors: readonly Rgb[] = [PAINT.bloom, PAINT.yellow, PAINT.white, PAINT.amethyst];
  const height = 0.2 + randomAt(variant, 0) * 0.18;
  return [
    ...box(frame, [0, height / 2, 0], [0.02, height, 0.02], PAINT.leaf, ["bottom", "top"]),
    ...blob(
      frame,
      [0, height, 0],
      [0.07, 0.05, 0.07],
      colors[Math.floor(randomAt(variant, 1) * colors.length)] ?? PAINT.bloom,
      variant,
      0,
    ),
  ];
};

export const planter = (frame: Frame, width: number, variant: number): Surface[] => [
  ...box(frame, [0, 0.23, 0.36], [width, 0.46, 0.56], PAINT.terracotta, ["bottom"]),
  ...box(frame, [0, 0.47, 0.36], [width - 0.1, 0.02, 0.46], PAINT.soil, ["bottom"]),
  ...Array.from({ length: Math.max(2, Math.round(width / 0.45)) }, (_, index) => {
    const count = Math.max(2, Math.round(width / 0.45));
    const place = moveFrame(frame, [((index + 0.5) / count - 0.5) * width, 0.46, 0.36]);
    const own = variant + index * 13;
    const roll = randomAt(own, 0);
    if (roll < 0.55) {
      return blob(
        place,
        [0, 0.2, 0],
        [0.3, 0.3 + roll * 0.35, 0.28],
        foliage(roll < 0.25 ? PAINT.fern : PAINT.leaf),
        own,
        0.6,
      );
    }
    return [0, 1, 2].flatMap((bud) =>
      flower(turnFrame(moveFrame(place, [(bud - 1) * 0.12, 0, (bud % 2) * 0.12]), bud), own + bud),
    );
  }).flat(),
  ...shadow(frame, [0, 0, 0.36], [width, 0.56], 0.4),
  ...block(frame, [0, 0.23, 0.34], [width, 0.46, 0.6]),
];
