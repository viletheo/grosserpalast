import { PAINT } from "../../constants/paint.js";
import type { Frame, Look, Surface } from "../../types/surface.js";
import { bark, foliage } from "../plants.js";
import { randomAt } from "../random.js";
import { blob, glowing, strut } from "../shapes.js";
import { pointIn } from "../solids.js";

export const ivy = (frame: Frame, tall: number, variant: number): Surface[] =>
  Array.from({ length: Math.round(tall / 0.42) }, (_, index) =>
    blob(
      frame,
      [
        (randomAt(variant, index) - 0.5) * 0.35,
        0.25 + index * 0.42,
        0.04 + randomAt(variant, index + 20) * 0.1,
      ],
      [0.3 + randomAt(variant, index + 40) * 0.16, 0.3, 0.2],
      foliage(index % 3 === 0 ? PAINT.leaf : PAINT.fern),
      variant + index,
      0.7,
    ),
  ).flat();

export const stub = (frame: Frame, height: number, lean: number, metal: Look): Surface[] =>
  strut(
    pointIn(frame, [0, 0, 0]),
    pointIn(frame, [lean, height, Math.abs(lean) * 0.6]),
    0.1,
    metal,
  );

export const shards = (frame: Frame, variant: number): Surface[] =>
  glowing(
    [0, 1, 2, 3, 4].map((index): Surface => {
      const at = (part: number) => randomAt(variant, index * 4 + part) - 0.5;
      const [x, z, size] = [at(0) * 1.6, at(1) * 1.2, 0.09 + (at(2) + 0.5) * 0.14];
      return {
        points: [
          pointIn(frame, [x, 0.014, z]),
          pointIn(frame, [x + size, 0.014, z + size * 0.4]),
          pointIn(frame, [x + size * 0.3, 0.014, z + size]),
        ],
        facing: [0, 1, 0],
        part: "plain",
        color: [0.75, 0.93, 0.95],
      };
    }),
    0.95,
  );

export const root = (frame: Frame, reach: number, variant: number): Surface[] => {
  const at = (index: number) =>
    pointIn(frame, [
      (randomAt(variant, index) - 0.5) * 0.5 + index * 0.1,
      index % 2 === 0 ? 0.02 : 0.1 + randomAt(variant, index + 5) * 0.08,
      (index / 4) * reach,
    ]);
  return [0, 1, 2, 3].flatMap((index) =>
    strut(at(index), at(index + 1), 0.17 - index * 0.035, bark),
  );
};
