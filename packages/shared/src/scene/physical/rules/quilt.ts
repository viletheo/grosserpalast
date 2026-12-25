import { add } from "../../space/rules/vector.js";
import type { Vector } from "../../space/types/vector.js";
import type { Cover, QuiltPoint, RunLayer } from "../types/strip.js";
import type { Rgb, Surface } from "../types/surface.js";
import { blend } from "./blend.js";
import { crossOf, facingOf } from "./face.js";
import { fade } from "./light.js";
import { uvOf } from "./trail.js";

export const smoothNormals = (
  grid: readonly (readonly Vector[])[],
  hint: (row: number) => Vector,
): Vector[][] =>
  grid.map((line, row) =>
    line.map((point, column) => {
      const [before, after] = [
        grid[Math.max(0, row - 1)]?.[column] ?? point,
        grid[Math.min(grid.length - 1, row + 1)]?.[column] ?? point,
      ];
      const [low, high] = [
        line[Math.max(0, column - 1)] ?? point,
        line[Math.min(line.length - 1, column + 1)] ?? point,
      ];
      return crossOf(add(after, before, -1), add(high, low, -1), hint(row));
    }),
  );

export const quilt = (
  grid: readonly (readonly QuiltPoint[])[],
  layers: readonly RunLayer[],
  hint: Vector | undefined,
  covered: Cover,
  shows: (row: number) => boolean = () => true,
): Surface[] =>
  grid.slice(1).flatMap((next, row) => {
    if (!shows(row)) return [];
    const line = grid[row] ?? next;
    return line.slice(1).flatMap((_, column): Surface[] => {
      const spots = [
        [row, column],
        [row + 1, column],
        [row + 1, column + 1],
        [row, column + 1],
      ] as const;
      const corners = spots.flatMap(([own, side]) => grid[own]?.[side] ?? []);
      const [first] = corners;
      if (!first || corners.length < 4) return [];
      const covers = layers.map((_, layer) =>
        spots.map(([own, side]) => (layer === 0 ? 1 : (covered[layer - 1]?.[own]?.[side] ?? 0))),
      );
      const base = covers.reduce(
        (found, cover, index) => (cover.every((value) => value > 0.995) ? index : found),
        0,
      );
      const points = corners.map(({ point }) => point);
      const facing = facingOf(points, hint ?? first.normal);
      return layers.flatMap((layer, index): Surface[] => {
        const cover = covers[index] ?? [];
        if (index < base || (index > base && cover.every((value) => value < 0.01))) return [];
        const { look, trail } = layer;
        const colorOf = ({ side }: QuiltPoint): Rgb =>
          trail ? blend(trail, look.color, fade(Math.abs(side) - 0.55, 0.75, 0)) : look.color;
        return [
          {
            points:
              index === base
                ? points
                : corners.map(({ point, normal }) => add(point, normal, 0.004 * (index - base))),
            facing,
            part: look.part,
            solid: index === base,
            color: look.color,
            colors: corners.map(colorOf),
            normals: corners.map(({ normal }) => normal),
            uvs: corners.map(({ across, along }) => uvOf(look, across, along)),
            shades: corners.map(({ shade }) => shade),
            ...(index === base ? {} : { alphas: cover }),
          },
        ];
      });
    });
  });
