import { PAINT } from "../../constants/paint.js";
import type { Frame, Surface } from "../../types/surface.js";
import { foliage } from "../plants.js";
import { blob, glowing, prism, strut } from "../shapes.js";
import { box, panel, pointIn } from "../solids.js";

export const gardenWindow = (frame: Frame, width: number, brightness: number): Surface[] => [
  ...glowing(
    [panel(frame, [0, 1.6, 0.012], [width, 2], [0.76, 0.93, 0.95])],
    brightness,
  ),
  ...[-0.5, 0, 0.5].flatMap((side) =>
    box(frame, [side * width, 1.6, 0.04], [0.08, 2.1, 0.09], PAINT.white, ["back"]),
  ),
  ...[0.58, 1.85, 2.62].flatMap((height) =>
    box(frame, [0, height, 0.04], [width + 0.08, 0.08, 0.09], PAINT.white, ["back"]),
  ),
  ...box(frame, [0, 0.52, 0.12], [width + 0.3, 0.05, 0.26], PAINT.white, ["back"]),
];

export const slats = (frame: Frame, width: number): Surface[] =>
  Array.from({ length: Math.round(width / 0.22) }, (_, index) =>
    box(
      frame,
      [(index + 0.5) * 0.22 - width / 2, 1.5, 0.035],
      [0.09, 3, 0.07],
      PAINT.wood,
      ["back", "top", "bottom"],
    ),
  ).flat();

export const hangingPlant = (frame: Frame, height: number, variant: number): Surface[] => {
  const low = height - 0.75;
  return [
    ...[-0.12, 0.12].flatMap((side) =>
      strut(
        pointIn(frame, [0, height, 0]),
        pointIn(frame, [side, low, 0]),
        0.015,
        PAINT.black,
      ),
    ),
    ...prism(frame, [0, low - 0.18, 0], 0.13, 0.2, 9, PAINT.terracotta, 0.18),
    ...[0, 1, 2, 3].flatMap((index) => {
      const angle = index * 1.7 + variant;
      return blob(
        frame,
        [Math.cos(angle) * 0.16, low - 0.08 - (index % 2) * 0.16, Math.sin(angle) * 0.16],
        [0.17, 0.2, 0.17],
        foliage(index % 2 === 0 ? PAINT.leaf : PAINT.fern),
        variant + index,
        0.6,
      );
    }),
  ];
};
