import type { Vector } from "../../space/types/vector.js";
import { DOWN, UP } from "../constants/directions.js";
import type { Frame, Paint, Surface, Uv } from "../types/surface.js";
import type { Pipe, Rail } from "../types/wall.js";
import { facingOf } from "./face.js";
import { shapeOfRail, spansIn } from "./rail.js";
import { randomAt } from "./random.js";
import { painted, pointIn } from "./solids.js";
import { add } from "../../space/rules/vector.js";

export const glowing = (surfaces: readonly Surface[], glow: number): Surface[] =>
  surfaces.map((surface) => ({ ...surface, glow }));

export const prism = (
  frame: Frame,
  [side, low, depth]: Vector,
  radius: number,
  tall: number,
  sides: number,
  paint: Paint,
  top = radius,
): Surface[] => {
  const ring = (reach: number, height: number) =>
    Array.from({ length: sides }, (_, index) => {
      const angle = (index / sides) * Math.PI * 2;
      return pointIn(frame, [side + Math.cos(angle) * reach, height, depth + Math.sin(angle) * reach]);
    });
  const middle = pointIn(frame, [side, low + tall / 2, depth]);
  const [below, above] = [ring(radius, low), ring(top, low + tall)];
  const step = (Math.PI * 2 * radius) / sides;
  const flat = (points: readonly Vector[], facing: Vector): Surface =>
    painted(
      points,
      facing,
      paint,
      points.map(([x, , z]) => [x, z] as const),
    );
  return [
    ...below.flatMap((from, index): Surface[] => {
      const next = (index + 1) % sides;
      const [to, up, over] = [below[next], above[next], above[index]];
      if (!to || !up || !over) return [];
      const points = top < 1e-3 ? [from, to, up] : [from, to, up, over];
      const uvs: Uv[] = [
        [index * step, low],
        [(index + 1) * step, low],
        [(index + 1) * step, low + tall],
        [index * step, low + tall],
      ];
      return [
        painted(points, facingOf(points, add(from, middle, -1)), paint, uvs.slice(0, points.length)),
      ];
    }),
    ...(top < 1e-3 ? [] : [flat(above, tall > 0 ? UP : DOWN)]),
  ];
};

export const blob = (
  frame: Frame,
  center: Vector,
  [wide, tall, deep]: Vector,
  paint: Paint,
  seed: number,
  rough = 0.3,
): Surface[] => {
  const [rows, columns] = [5, 8];
  const at = (row: number, column: number): Vector => {
    const place = column % columns;
    const pole = row === 0 || row === rows;
    const swell = 1 + rough * (randomAt(seed, pole ? row : row * columns + place) - 0.5);
    const [lift, turn] = [(row / rows) * Math.PI, (place / columns) * Math.PI * 2];
    return pointIn(frame, [
      center[0] + Math.sin(lift) * Math.cos(turn) * wide * swell,
      center[1] - Math.cos(lift) * tall * swell,
      center[2] + Math.sin(lift) * Math.sin(turn) * deep * swell,
    ]);
  };
  const middle = pointIn(frame, center);
  return Array.from({ length: rows * columns }, (_, index) => {
    const [row, column] = [Math.floor(index / columns), index % columns];
    const corners = [
      [row, column],
      [row, column + 1],
      [row + 1, column + 1],
      [row + 1, column],
    ] as const;
    const used = row === 0 ? corners.slice(1) : row === rows - 1 ? corners.slice(0, 3) : corners;
    const points = used.map(([r, c]) => at(r, c));
    const first = points[0] ?? middle;
    return {
      ...painted(
        points,
        facingOf(points, add(first, middle, -1)),
        paint,
        used.map(([r, c]) => [(c / columns) * wide * 5, (r / rows) * tall * 3] as const),
      ),
    };
  });
};

export const ringed = <T>(
  center: Vector,
  radius: number,
  count: number,
  build: (place: Vector, index: number) => T[],
): T[] =>
  Array.from({ length: count }, (_, index) => index).flatMap((index) => {
    const angle = (index / count) * Math.PI * 2;
    return build(
      [center[0] + Math.cos(angle) * radius, center[1], center[2] + Math.sin(angle) * radius],
      index,
    );
  });

export const strut = (from: Vector, to: Vector, thick: number, paint: Paint): Surface[] => {
  const way = add(to, from, -1);
  const length = Math.hypot(...way) || 1;
  const [x, y, z] = [way[0] / length, way[1] / length, way[2] / length];
  const flat = Math.hypot(x, z);
  const side: Vector = flat < 0.05 ? [1, 0, 0] : [z / flat, 0, -x / flat];
  const up: Vector = [
    y * side[2] - z * side[1],
    z * side[0] - x * side[2],
    x * side[1] - y * side[0],
  ];
  const corner = (end: Vector, across: number, above: number) =>
    add(add(end, side, (across * thick) / 2), up, (above * thick) / 2);
  const faces = [
    [side, 1, -1, 1, 1],
    [side, -1, -1, -1, 1],
    [up, -1, 1, 1, 1],
    [up, -1, -1, 1, -1],
  ] as const;
  return faces.map(([axis, a, b, c, d], index) =>
    painted(
      [corner(from, a, b), corner(from, c, d), corner(to, c, d), corner(to, a, b)],
      index % 2 === 0 ? axis : [-axis[0], -axis[1], -axis[2]],
      paint,
      [
        [0, 0],
        [thick, 0],
        [thick, length],
        [0, length],
      ],
    ),
  );
};

export const spike = (from: Vector, to: Vector, thick: number, paint: Paint): Surface[] => {
  const at = (t: number): Vector => [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
    from[2] + (to[2] - from[2]) * t,
  ];
  const body = strut(from, at(0.72), thick, paint);
  return [
    ...body,
    ...body.map((face) => {
      const [, , c, d] = face.points;
      const points = c && d ? [d, c, to] : face.points;
      return painted(points, facingOf(points, face.facing), paint, [
        [0, 0],
        [thick, 0],
        [thick / 2, thick],
      ]);
    }),
  ];
};

export const blade = (points: readonly Vector[], paint: Paint): Surface[] => {
  const facing = facingOf(points, UP);
  const uvs = points.map(([x, y, z]) => [x + y * 0.5, z + y * 0.5] as const);
  return [
    painted(points, facing, paint, uvs),
    painted(points, [-facing[0], -facing[1], -facing[2]], paint, uvs),
  ];
};

export const pipes = (rail: Rail, runs: readonly Pipe[]): Surface[] => {
  const shape = shapeOfRail(rail);
  const sides = 6;
  return runs.flatMap(({ inset, height, radius, paint }) => {
    const place = (index: number, turn: number) => {
      const angle = (turn / sides) * Math.PI * 2;
      return shape.at(index, inset + Math.cos(angle) * radius, height + Math.sin(angle) * radius);
    };
    return spansIn(shape).flatMap((index) =>
      Array.from({ length: sides }, (_, turn) => {
        const points = [
          place(index, turn),
          place(index + 1, turn),
          place(index + 1, turn + 1),
          place(index, turn + 1),
        ];
        const middle = shape.at(index, inset, height);
        const hint = add(place(index, turn + 0.5), middle, -1);
        return painted(points, facingOf(points, hint), paint, [
          [shape.along(index), 0],
          [shape.along(index + 1), 0],
          [shape.along(index + 1), radius],
          [shape.along(index), radius],
        ]);
      }),
    );
  });
};
