import { add } from "@rabbithxle/shared/scene/space/rules/vector";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import type { Triangle } from "../types/player.js";

export const minus = (first: Vector, second: Vector): Vector => add(first, second, -1);

export const dot = (first: Vector, second: Vector): number =>
  first[0] * second[0] + first[1] * second[1] + first[2] * second[2];

export const cross = (first: Vector, second: Vector): Vector => [
  first[1] * second[2] - first[2] * second[1],
  first[2] * second[0] - first[0] * second[2],
  first[0] * second[1] - first[1] * second[0],
];

export const clamp = (value: number): number => Math.min(1, Math.max(0, value));

export const nearestOnTriangle = (point: Vector, [a, b, c]: Triangle): Vector => {
  const [ab, ac, ap] = [minus(b, a), minus(c, a), minus(point, a)];
  const [d1, d2] = [dot(ab, ap), dot(ac, ap)];
  if (d1 <= 0 && d2 <= 0) return a;
  const bp = minus(point, b);
  const [d3, d4] = [dot(ab, bp), dot(ac, bp)];
  if (d3 >= 0 && d4 <= d3) return b;
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return add(a, ab, d1 / (d1 - d3 || 1));
  const cp = minus(point, c);
  const [d5, d6] = [dot(ab, cp), dot(ac, cp)];
  if (d6 >= 0 && d5 <= d6) return c;
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return add(a, ac, d2 / (d2 - d6 || 1));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    return add(b, minus(c, b), (d4 - d3) / (d4 - d3 + d5 - d6 || 1));
  }
  const total = va + vb + vc || 1;
  return add(add(a, ab, vb / total), ac, vc / total);
};

export const nearestOnEdges = (
  low: Vector,
  tall: number,
  from: Vector,
  to: Vector,
): readonly [own: Vector, other: Vector] => {
  const edge = minus(to, from);
  const flat = edge[0] * edge[0] + edge[2] * edge[2];
  const place =
    flat < 1e-9
      ? 0
      : clamp(((low[0] - from[0]) * edge[0] + (low[2] - from[2]) * edge[2]) / flat);
  const height = from[1] + edge[1] * place;
  const own: Vector = [low[0], Math.min(low[1] + tall, Math.max(low[1], height)), low[2]];
  const back = clamp(dot(minus(own, from), edge) / (dot(edge, edge) || 1));
  return [own, add(from, edge, back)];
};

export const crossingAt = (low: Vector, tall: number, triangle: Triangle): Vector | undefined => {
  const [a, b, c] = triangle;
  const normal = cross(minus(b, a), minus(c, a));
  if (Math.abs(normal[1]) < 1e-9) return undefined;
  const rise = dot(normal, minus(a, low)) / normal[1];
  if (rise < 0 || rise > tall) return undefined;
  const point: Vector = [low[0], low[1] + rise, low[2]];
  const near = nearestOnTriangle(point, triangle);
  return dot(minus(near, point), minus(near, point)) < 1e-9 ? point : undefined;
};
