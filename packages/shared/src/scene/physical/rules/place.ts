import { raise } from "../../space/rules/vector.js";
import type { Vector } from "../../space/types/vector.js";
import type { SentPlace, SentShift } from "../types/block.js";
import type { Triangle } from "../types/mesh.js";

export const shifted = ([dx, dy, dz, turn]: SentShift, [x, y, z]: Vector): Vector => [
  x * Math.cos(turn) + z * Math.sin(turn) + dx,
  y + dy,
  z * Math.cos(turn) - x * Math.sin(turn) + dz,
];

export const sideAt = ({ marks }: Pick<SentPlace, "marks">, [x, y, z]: Vector): number => {
  let [nearest, found] = [Infinity, 0];
  for (const [mx, my, mz, side] of marks) {
    const distance = Math.hypot(mx - x, mz - z) + Math.abs(my - y) * 0.5;
    if (distance < nearest) [nearest, found] = [distance, side];
  }
  return found;
};

export const barriersOf = ({ closed }: Pick<SentPlace, "closed">): Triangle[] =>
  closed.flatMap(([left, right, height]): Triangle[] => {
    const [high, far] = [raise(left, height), raise(right, height)];
    return [
      [left, right, far],
      [left, far, high],
    ];
  });

export const keysOf = ({ sides }: SentPlace): Set<string> =>
  new Set(sides.flatMap(({ blocks, backdrop }) => [...blocks, ...(backdrop ? [backdrop] : [])]));
