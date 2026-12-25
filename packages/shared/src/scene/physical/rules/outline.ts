import type { Vector } from "../../space/types/vector.js";

export const outwards = (from: Vector, to: Vector): Vector => {
  const [x, z] = [to[0] - from[0], to[2] - from[2]];
  const length = Math.hypot(x, z) || 1;
  return [-z / length, 0, x / length];
};

export const between = (from: Vector, to: Vector, t: number): Vector => [
  from[0] + (to[0] - from[0]) * t,
  from[1] + (to[1] - from[1]) * t,
  from[2] + (to[2] - from[2]) * t,
];

export const pairsOf = (line: readonly Vector[]): (readonly [Vector, Vector])[] =>
  line.slice(1).map((to, index) => [line[index] ?? to, to] as const);
