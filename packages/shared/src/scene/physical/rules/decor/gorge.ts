import { UP } from "../../constants/directions.js";
import { PAINT } from "../../constants/paint.js";
import type { Frame, Look, Surface } from "../../types/surface.js";
import type { Shore } from "../../types/strip.js";
import { bark, foliage, stone } from "../plants.js";
import { randomAt } from "../random.js";
import { blob, strut } from "../shapes.js";
import { pointIn } from "../solids.js";

export const stream = (shores: readonly Shore[]): Surface[] => {
  const edge = ({ frame, width }: Shore, side: number) => pointIn(frame, [side * width, 0.016, 0]);
  return shores.slice(1).map((shore, index): Surface => {
    const before = shores[index] ?? shore;
    return {
      points: [edge(before, -1), edge(shore, -1), edge(shore, 1), edge(before, 1)],
      facing: UP,
      part: "plain",
      color: PAINT.water,
      glow: shore.glow,
      solid: false,
    };
  });
};

export const vines = (frame: Frame, top: number, long: number, variant: number): Surface[] =>
  Array.from({ length: Math.round(long / 0.36) }, (_, index) =>
    blob(
      frame,
      [(randomAt(variant, index) - 0.5) * 0.22, top - index * 0.36, 0.06],
      [0.24 - index * 0.012, 0.26, 0.14],
      foliage(index % 2 === 0 ? PAINT.fern : PAINT.leaf),
      variant + index,
      0.7,
    ),
  ).flat();

export const caveMouth = (
  frame: Frame,
  width: number,
  height: number,
  variant: number,
): Surface[] => {
  const mossy: Look = stone([0.5, 0.52, 0.42]);
  return [
    ...Array.from({ length: 17 }, (_, index) => {
      const angle = Math.PI * (index / 16);
      const swell = 0.45 + randomAt(variant, index) * 0.35;
      return blob(
        frame,
        [
          -Math.cos(angle) * (width / 2 + 0.25),
          Math.sin(angle) ** 0.7 * (height + 0.1),
          0.1,
        ],
        [swell, swell * 0.95, 0.5 + randomAt(variant, index + 20) * 0.35],
        index % 3 === 0 ? stone(PAINT.stone) : mossy,
        variant + index,
        0.7,
      );
    }).flat(),
    ...Array.from({ length: 9 }, (_, index) => {
      const side = (index / 8 - 0.5) * (width + 1.6);
      return blob(
        frame,
        [side, 6 + randomAt(variant, index + 40) * 0.7, -0.2],
        [0.85, 0.8 + randomAt(variant, index + 50) * 0.5, 0.7],
        index % 4 === 1 ? foliage(PAINT.fern) : mossy,
        variant + index + 60,
        0.6,
      );
    }).flat(),
    ...Array.from({ length: 7 }, (_, index) => {
      const side = (index / 6 - 0.5) * width * 0.9;
      const long = 0.5 + randomAt(variant, index + 70) * 1.1;
      return strut(
        pointIn(frame, [side, height + 0.2, 0.35]),
        pointIn(frame, [side + (randomAt(variant, index + 80) - 0.5) * 0.4, height - long, 0.45]),
        0.05,
        bark,
      );
    }).flat(),
  ];
};
