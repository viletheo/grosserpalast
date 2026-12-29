import type { Vector } from "../../../space/types/vector.js";
import { UP } from "../../constants/directions.js";
import type { LandGrid } from "../../types/outdoors.js";
import type { Look, Rgb, Surface } from "../../types/surface.js";

export const unpackColor = (color: number): Rgb => [
  ((color >> 16) & 255) / 255,
  ((color >> 8) & 255) / 255,
  (color & 255) / 255,
];

export const land = (
  { left, back, columns, cell, heights, colors, hidden, isSolid }: LandGrid,
  look: Look,
): Surface[] => {
  const rows = heights.length / columns;
  const skipped = new Set(hidden);
  const heightOf = (column: number, row: number) =>
    heights[
      Math.min(rows - 1, Math.max(0, row)) * columns + Math.min(columns - 1, Math.max(0, column))
    ] ?? 0;
  const vertices = heights.map((height, index) => {
    const [column, row] = [index % columns, Math.floor(index / columns)];
    const x = heightOf(column - 1, row) - heightOf(column + 1, row);
    const z = heightOf(column, row - 1) - heightOf(column, row + 1);
    const length = Math.hypot(x, 2 * cell, z);
    const point: Vector = [(left + column) * cell, height, (back + row) * cell];
    const normal: Vector = [x / length, (2 * cell) / length, z / length];
    return { point, normal, color: unpackColor(colors[index] ?? 0) };
  });
  return Array.from({ length: (columns - 1) * (rows - 1) }, (_, index) => index)
    .filter((index) => !skipped.has(index))
    .map((index): Surface => {
      const at = Math.floor(index / (columns - 1)) * columns + (index % (columns - 1));
      const own = [at, at + 1, at + columns + 1, at + columns].flatMap(
        (corner) => vertices[corner] ?? [],
      );
      return {
        points: own.map(({ point }) => point),
        facing: UP,
        solid: isSolid,
        part: look.part,
        color: look.color,
        colors: own.map(({ color }) => color),
        normals: own.map(({ normal }) => normal),
        uvs: own.map(({ point: [x, , z] }) => [x / look.scale, z / look.scale] as const),
      };
    });
};
