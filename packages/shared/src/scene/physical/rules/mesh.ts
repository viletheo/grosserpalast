import type { Crowd } from "../types/outdoors.js";
import type { CrowdData, MeshData } from "../types/mesh.js";
import type { Baked, VisiblePart } from "../types/surface.js";
import { dot, normalOf } from "./face.js";

const [ZERO, WHITE, DARK, NOWHERE] = [[0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0]] as const;

export const meshDataOf = (
  part: VisiblePart,
  blends: boolean,
  surfaces: readonly Baked[],
): MeshData => {
  const total = surfaces.reduce((sum, { points }) => sum + points.length, 0);
  const corners = surfaces.reduce((sum, { points }) => sum + Math.max(0, points.length - 2) * 3, 0);
  const isLit = surfaces.some(({ lights }) => lights !== undefined);
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 4);
  const uvs = new Float32Array(total * 2);
  const indices = new Uint32Array(corners);
  const lit = isLit ? total : 0;
  const [normals, lights, ways] = [new Float32Array(lit * 3), new Float32Array(lit * 4), new Float32Array(lit * 3)];
  let first = 0;
  let next = 0;
  for (const { points, facing, tints, uvs: places, normals: sides, lights: shone, ways: led } of surfaces) {
    const flipped = dot(normalOf(points), facing) < 0;
    for (let index = 0; index < points.length; index += 1) {
      const at = first + index;
      positions.set(points[index] ?? ZERO, at * 3);
      colors.set(tints[index] ?? WHITE, at * 4);
      uvs.set(places?.[index] ?? NOWHERE, at * 2);
      if (!isLit) continue;
      normals.set(sides?.[index] ?? facing, at * 3);
      lights.set(shone?.[index] ?? DARK, at * 4);
      ways.set(led?.[index] ?? ZERO, at * 3);
    }
    for (let index = 2; index < points.length; index += 1) {
      indices[next] = first;
      indices[next + 1] = first + (flipped ? index - 1 : index);
      indices[next + 2] = first + (flipped ? index : index - 1);
      next += 3;
    }
    first += points.length;
  }
  return { part, blends, positions, colors, uvs, indices, ...(isLit ? { normals, lights, ways } : {}) };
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
