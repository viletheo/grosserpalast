import { LETTERS } from "../constants/letters.js";
import type { Point, Stroke } from "../types/lettering.js";
import type { Frame, Rgb, Surface } from "../types/surface.js";
import { pointIn } from "./solids.js";

export const smooth = ({ points, round }: Stroke): Stroke["points"] => {
  if (!round) return points;
  const cut = (line: Stroke["points"]): Stroke["points"] => {
    const [first, last] = [line[0], line.at(-1)];
    if (!first || !last) return line;
    const middle = line.slice(1).flatMap((to, index) => {
      const from = line[index] ?? to;
      const at = (t: number) =>
        [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t] as const;
      return [at(0.25), at(0.75)];
    });
    return [first, ...middle.slice(1, -1), last];
  };
  return cut(cut(points));
};

export const letterEdges = (letter: string): readonly [left: number, right: number] => {
  const places = (LETTERS[letter] ?? []).flatMap(({ points }) => points.map(([x]) => x));
  return places.length === 0 ? [0, 1.8] : [Math.min(...places), Math.max(...places)];
};

export const textWidth = (text: string): number =>
  [...text].reduce((width, letter) => {
    const [left, right] = letterEdges(letter);
    return width + right - left + 1.5;
  }, -1.5);

export const widen = (line: Stroke["points"], thick: number): [Point, Point][] => {
  const ways = line.slice(1).map((to, index): Point => {
    const from = line[index] ?? to;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    return [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  });
  return line.map((point, index): [Point, Point] => {
    const before = ways[index - 1] ?? ways[index] ?? [1, 0];
    const after = ways[index] ?? before;
    const cap = index === 0 ? -thick : index === line.length - 1 ? thick : 0;
    const [x, y] = [-(before[1] + after[1]), before[0] + after[0]];
    const reach = (2 * thick) / Math.max(0.5, x * x + y * y);
    const [cx, cy] = [point[0] + after[0] * cap, point[1] + after[1] * cap];
    return [
      [cx + x * reach, cy + y * reach],
      [cx - x * reach, cy - y * reach],
    ];
  });
};

export const lettering = (
  frame: Frame,
  text: string,
  [side, height, depth]: readonly [number, number, number],
  size: number,
  color: Rgb,
): Surface[] => {
  const scale = size / 6;
  const total = textWidth(text);
  return [...text].flatMap((letter, index) => {
    const start = textWidth(text.slice(0, index)) + 1.5 - total / 2 - letterEdges(letter)[0];
    const at = ([x, y]: Point) =>
      pointIn(frame, [side + (start + x) * scale, height + (y - 3) * scale, depth]);
    return (LETTERS[letter] ?? []).flatMap((stroke) => {
      const edges = widen(smooth(stroke), 0.38);
      return edges.slice(1).flatMap((to, step): Surface[] => {
        const from = edges[step];
        return from
          ? [
              {
                points: [at(from[0]), at(from[1]), at(to[1]), at(to[0])],
                facing: frame.out,
                part: "plain",
                color,
              },
            ]
          : [];
      });
    });
  });
};
