import { PAINT } from "../../constants/paint.js";
import type { Frame, Rgb, Surface } from "../../types/surface.js";
import { flower, foliage, tree } from "../plants.js";
import { randomAt } from "../random.js";
import { blob, glowing, prism } from "../shapes.js";
import { box, moveFrame, shadow, sheet } from "../solids.js";
import { block, post } from "../hulls.js";

export const bench = (frame: Frame): Surface[] => [
  ...box(frame, [0, 0.45, 0], [1.4, 0.06, 0.42], PAINT.wood),
  ...[-0.55, 0.55].flatMap((side) =>
    box(frame, [side, 0.21, 0], [0.08, 0.42, 0.36], PAINT.frame, ["bottom"]),
  ),
  ...shadow(frame, [0, 0, 0], [1.4, 0.4], 0.4),
  ...block(frame, [0, 0.24, 0], [1.4, 0.48, 0.42]),
];

export const pond = (frame: Frame, radius: number, rim: Surface["color"]): Surface[] => [
  ...prism(frame, [0, 0, 0], radius + 0.18, 0.46, 20, rim),
  ...glowing(prism(frame, [0, 0.42, 0], radius, 0.05, 20, PAINT.water), 0.95),
  ...Array.from({ length: 5 }, (_, index) => {
    const angle = index * 2.4;
    const away = radius * (0.3 + (index % 3) * 0.22);
    return prism(
      frame,
      [Math.cos(angle) * away, 0.472, Math.sin(angle) * away],
      0.2,
      0.012,
      7,
      PAINT.leaf,
    );
  }).flat(),
  ...shadow(frame, [0, 0, 0], [radius * 1.6, radius * 1.6], 0.35),
  ...post(frame, [0, 0, 0], radius + 0.18, 0.6),
];

export const flowerBed = (frame: Frame, width: number, deep: number, variant: number): Surface[] => [
  ...box(frame, [0, 0.2, 0], [width, 0.4, deep], PAINT.terracotta, ["bottom", "top"]),
  sheet(frame, [0, 0.36, 0], [width - 0.12, deep - 0.12], PAINT.soil),
  ...Array.from({ length: Math.round(width * deep * 1.6) }, (_, index) => {
    const place = moveFrame(frame, [
      (randomAt(variant, index * 2) - 0.5) * (width - 0.5),
      0.36,
      (randomAt(variant, index * 2 + 1) - 0.5) * (deep - 0.5),
    ]);
    return index % 3 === 0
      ? blob(
          place,
          [0, 0.16, 0],
          [0.3, 0.26, 0.3],
          foliage(index % 2 === 0 ? PAINT.leaf : PAINT.fern),
          variant + index,
          0.5,
        )
      : flower(place, variant + index);
  }).flat(),
  ...shadow(frame, [0, 0, 0], [width, deep], 0.4),
  ...block(frame, [0, 0.2, 0], [width, 0.4, deep]),
];

export const pottedTree = (frame: Frame, variant: number): Surface[] => [
  ...prism(frame, [0, 0, 0], 0.32, 0.55, 10, PAINT.terracotta, 0.42),
  ...tree(moveFrame(frame, [0, 0.5, 0]), 2.1, 0.62, variant),
  ...post(frame, [0, 0, 0], 0.38, 1),
];

export const fountain = (frame: Frame): Surface[] => [
  ...pond(frame, 0.85, PAINT.stone),
  ...prism(frame, [0, 0.3, 0], 0.16, 0.9, 8, PAINT.stone),
  ...prism(frame, [0, 1.2, 0], 0.2, 0.16, 12, PAINT.stone, 0.5),
  ...glowing(prism(frame, [0, 1.33, 0], 0.44, 0.04, 12, PAINT.water), 0.95),
];

export const palmIsland = (frame: Frame): Surface[] => [
  ...prism(frame, [0, 0, 0], 2.7, 0.4, 24, PAINT.stone),
  ...post(frame, [0, 0, 0], 2.7, 0.4),
  ...prism(frame, [0, 0.38, 0], 2.5, 0.04, 24, PAINT.soil),
];

export const mound = (frame: Frame, color: Rgb, variant: number): Surface[] =>
  blob(frame, [0, 0.2, 0], [0.45, 0.36, 0.45], foliage(color), variant, 0.5);
