import type { Vector } from "../types/vector.js";

export const add = (first: Vector, second: Vector, scale = 1): Vector => [
  first[0] + second[0] * scale,
  first[1] + second[1] * scale,
  first[2] + second[2] * scale,
];

export const opposite = ([x, y, z]: Vector): Vector => [-x, -y, -z];

export const raise = ([x, y, z]: Vector, height: number): Vector => [x, y + height, z];

export const flatLength = (from: Vector, to: Vector): number =>
  Math.hypot(to[0] - from[0], to[2] - from[2]);

export const rightOf = ([x, , z]: Vector): Vector => [z, 0, -x];
