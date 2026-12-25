import type { Crowd } from "../types/outdoors.js";
import type { CrowdData, MeshData } from "../types/mesh.js";
import type { Baked, VisiblePart } from "../types/surface.js";
import { dot, normalOf } from "./face.js";

export const meshDataOf = (
  part: VisiblePart,
  blends: boolean,
  surfaces: readonly Baked[],
): MeshData => {
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  surfaces.forEach(({ points, facing, tints, uvs: places }) => {
    const flipped = dot(normalOf(points), facing) < 0;
    const first = positions.length / 3;
    points.forEach((point, index) => {
      positions.push(...point);
      colors.push(...(tints[index] ?? [1, 1, 1, 1]));
      uvs.push(...(places?.[index] ?? [0, 0]));
    });
    points.slice(2).forEach((_, index) => {
      const [second, third] = [first + index + 1, first + index + 2];
      indices.push(first, ...(flipped ? [second, third] : [third, second]));
    });
  });
  return {
    part,
    blends,
    positions: Float32Array.from(positions),
    colors: Float32Array.from(colors),
    uvs: Float32Array.from(uvs),
    indices: Uint32Array.from(indices),
  };
};

export const meshesOf = (surfaces: readonly Baked[], size = Infinity): MeshData[] => {
  const groups = new Map<string, { part: VisiblePart; blends: boolean; own: Baked[] }>();
  surfaces.forEach((surface) => {
    const { part, blends = false, points } = surface;
    const [point] = points;
    if (part === "hull" || !point) return;
    const cell = Number.isFinite(size)
      ? `${Math.floor(point[0] / size)},${Math.floor(point[2] / size)}`
      : "";
    const key = `${part}|${blends}|${cell}`;
    const group = groups.get(key) ?? { part, blends, own: [] };
    group.own.push(surface);
    groups.set(key, group);
  });
  return [...groups.values()]
    .sort((first, second) => Number(first.blends) - Number(second.blends))
    .map(({ part, blends, own }) => meshDataOf(part, blends, own));
};

export const crowdDataOf = ({ name, placements }: Crowd): CrowdData => {
  const matrices = new Float32Array(placements.length * 16);
  placements.forEach(({ position, turn, size }, index) => {
    const [cosine, sine] = [Math.cos(turn) * size, Math.sin(turn) * size];
    matrices.set(
      [cosine, 0, -sine, 0, 0, size, 0, 0, sine, 0, cosine, 0, ...position, 1],
      index * 16,
    );
  });
  return {
    name,
    matrices,
    tints: Float32Array.from(placements.flatMap(({ tint }) => [...tint, 1])),
  };
};
