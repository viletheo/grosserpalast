import type { Vector } from "../../space/types/vector.js";
import { GEOMETRY } from "../constants/geometry.js";
import type { Solid, Triangle } from "../types/mesh.js";
import type { Surface, Touched } from "../types/surface.js";

export const cellKey = (x: number, z: number): number =>
  (Math.floor(x) + 4096) * 8192 + Math.floor(z) + 4096;

export const isSolid = ({ points, part, solid }: Touched): boolean => {
  if (solid !== undefined) return solid;
  if (part === "shade") return false;
  const spread = ([0, 1, 2] as const).map((axis) => {
    const values = points.map((point) => point[axis]);
    return Math.max(...values) - Math.min(...values);
  });
  return Math.hypot(...spread) >= GEOMETRY.solid;
};

export const loose = (surfaces: readonly Surface[]): Surface[] =>
  surfaces.map((surface) => ({ ...surface, solid: surface.part === "hull" }));

export const solidOf = (surfaces: readonly Touched[]): Solid => {
  const triangles: number[] = [];
  const cells = new Map<number, number[]>();
  surfaces.filter(isSolid).forEach(({ points }) => {
    const [first] = points;
    points.slice(2).forEach((third, index) => {
      const second = points[index + 1];
      if (!first || !second) return;
      const item = triangles.length / 9;
      triangles.push(...first, ...second, ...third);
      const range = (axis: 0 | 2) =>
        [
          Math.floor(Math.min(first[axis], second[axis], third[axis])),
          Math.floor(Math.max(first[axis], second[axis], third[axis])),
        ] as const;
      const [[left, right], [back, front]] = [range(0), range(2)];
      for (let x = left; x <= right; x += 1) {
        for (let z = back; z <= front; z += 1) {
          const key = cellKey(x, z);
          const own = cells.get(key) ?? [];
          own.push(item);
          cells.set(key, own);
        }
      }
    });
  });
  const keys = [...cells.keys()].sort((first, second) => first - second);
  const lists = keys.map((key) => cells.get(key) ?? []);
  let next = 0;
  const starts = [0, ...lists.map((own) => (next += own.length))];
  return {
    triangles: Float32Array.from(triangles),
    cells: Int32Array.from(keys),
    starts: Int32Array.from(starts),
    items: Int32Array.from(lists.flat()),
  };
};

export const indexOfCell = (cells: Int32Array, key: number): number => {
  let [low, high] = [0, cells.length - 1];
  while (low <= high) {
    const middle = (low + high) >> 1;
    const own = cells[middle] ?? 0;
    if (own === key) return middle;
    if (own < key) low = middle + 1;
    else high = middle - 1;
  }
  return -1;
};

export const trianglesNear = (
  { triangles, cells, starts, items }: Solid,
  low: Vector,
  high: Vector,
): Triangle[] => {
  const found = new Set<number>();
  for (let x = Math.floor(low[0]); x <= Math.floor(high[0]); x += 1) {
    for (let z = Math.floor(low[2]); z <= Math.floor(high[2]); z += 1) {
      const index = indexOfCell(cells, cellKey(x, z));
      if (index < 0) continue;
      for (let item = starts[index] ?? 0; item < (starts[index + 1] ?? 0); item += 1) {
        found.add(items[item] ?? 0);
      }
    }
  }
  const cornerOf = (item: number, corner: number): Vector => {
    const at = item * 9 + corner * 3;
    return [triangles[at] ?? 0, triangles[at + 1] ?? 0, triangles[at + 2] ?? 0];
  };
  const isNear = (item: number): boolean =>
    ([0, 1, 2] as const).every((axis) => {
      const at = item * 9 + axis;
      const [a, b, c] = [triangles[at] ?? 0, triangles[at + 3] ?? 0, triangles[at + 6] ?? 0];
      return Math.max(a, b, c) >= low[axis] && Math.min(a, b, c) <= high[axis];
    });
  const near: Triangle[] = [];
  found.forEach((item) => {
    if (isNear(item)) near.push([cornerOf(item, 0), cornerOf(item, 1), cornerOf(item, 2)]);
  });
  return near;
};
