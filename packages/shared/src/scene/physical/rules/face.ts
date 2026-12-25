import type { Vector } from "../../space/types/vector.js";

export const dot = (first: Vector, second: Vector): number =>
  first[0] * second[0] + first[1] * second[1] + first[2] * second[2];

export const normalOf = (points: readonly Vector[]): Vector => {
  const [x, y, z] = points.reduce<Vector>(
    (sum, point, index) => {
      const next = points[(index + 1) % points.length] ?? point;
      return [
        sum[0] + (point[1] - next[1]) * (point[2] + next[2]),
        sum[1] + (point[2] - next[2]) * (point[0] + next[0]),
        sum[2] + (point[0] - next[0]) * (point[1] + next[1]),
      ];
    },
    [0, 0, 0],
  );
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
};

export const crossOf = (first: Vector, second: Vector, hint: Vector): Vector => {
  const [x, y, z] = [
    first[1] * second[2] - first[2] * second[1],
    first[2] * second[0] - first[0] * second[2],
    first[0] * second[1] - first[1] * second[0],
  ];
  const length = Math.hypot(x, y, z) || 1;
  const way = x * hint[0] + y * hint[1] + z * hint[2] < 0 ? -1 : 1;
  return [(x / length) * way, (y / length) * way, (z / length) * way];
};

export const facingOf = (points: readonly Vector[], hint: Vector): Vector => {
  const normal = normalOf(points);
  return dot(normal, hint) < 0 ? [-normal[0], -normal[1], -normal[2]] : normal;
};
