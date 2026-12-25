import type { PathPoint } from "../types/path.js";
import type { Vector } from "../types/vector.js";

export const mix = (from: number, to: number, t: number): number => from + (to - from) * t;

export const flatDirection = (x: number, z: number): Vector => {
  const length = Math.hypot(x, z) || 1;
  return [x / length, 0, z / length];
};

export const bendPoint = (
  { position: [x, y, z], forward }: PathPoint,
  side: number,
  height: number,
): Vector => [x + forward[2] * side, y + height, z - forward[0] * side];

export const mixPoints = (first: PathPoint, second: PathPoint, t: number): PathPoint => ({
  position: [
    mix(first.position[0], second.position[0], t),
    mix(first.position[1], second.position[1], t),
    mix(first.position[2], second.position[2], t),
  ],
  forward: flatDirection(
    mix(first.forward[0], second.forward[0], t),
    mix(first.forward[2], second.forward[2], t),
  ),
});

export const pointAt = (path: readonly PathPoint[], t: number): PathPoint => {
  const place = Math.min(1, Math.max(0, t)) * (path.length - 1);
  const index = Math.min(path.length - 2, Math.floor(place));
  const [first, second] = [path[index], path[index + 1]];
  if (!first || !second) throw new RangeError("A path needs at least two points");
  return mixPoints(first, second, place - index);
};
