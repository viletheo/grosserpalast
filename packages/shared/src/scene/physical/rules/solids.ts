import type { Vector } from "../../space/types/vector.js";
import { DOWN, UP } from "../constants/directions.js";
import type { Frame, Paint, Side, Surface, Uv } from "../types/surface.js";
import { add, opposite, rightOf } from "../../space/rules/vector.js";

export const frameFacing = (origin: Vector, out: Vector): Frame => ({
  origin,
  out,
  right: rightOf(opposite(out)),
});

export const pointIn = ({ origin, right, out }: Frame, [side, height, depth]: Vector): Vector => [
  origin[0] + right[0] * side + out[0] * depth,
  origin[1] + height,
  origin[2] + right[2] * side + out[2] * depth,
];

export const moveFrame = (frame: Frame, offset: Vector): Frame => ({
  ...frame,
  origin: pointIn(frame, offset),
});

export const turnFrame = ({ origin, right, out }: Frame, angle: number): Frame => {
  const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
  const mix = (first: Vector, second: Vector, a: number, b: number): Vector =>
    add([first[0] * a, 0, first[2] * a], second, b);
  return { origin, right: mix(right, out, cosine, sine), out: mix(right, out, -sine, cosine) };
};

export const painted = (
  points: readonly Vector[],
  facing: Vector,
  paint: Paint,
  uvs: readonly Uv[],
): Surface =>
  "part" in paint
    ? {
        points,
        facing,
        part: paint.part,
        color: paint.color,
        uvs: uvs.map(([u, v]) => [u / paint.scale, v / paint.scale] as const),
      }
    : { points, facing, part: "plain", color: paint };

export const panel = (
  frame: Frame,
  [side, height, depth]: Vector,
  [width, tall]: readonly [number, number],
  paint: Paint,
): Surface => {
  const [left, right] = [side - width / 2, side + width / 2];
  const [low, high] = [height - tall / 2, height + tall / 2];
  return painted(
    [
      pointIn(frame, [left, low, depth]),
      pointIn(frame, [right, low, depth]),
      pointIn(frame, [right, high, depth]),
      pointIn(frame, [left, high, depth]),
    ],
    frame.out,
    paint,
    [
      [left, low],
      [right, low],
      [right, high],
      [left, high],
    ],
  );
};

export const sheet = (
  frame: Frame,
  [side, height, depth]: Vector,
  [width, deep]: readonly [number, number],
  paint: Paint,
  facing: Vector = UP,
): Surface => {
  const [left, right] = [side - width / 2, side + width / 2];
  const [near, far] = [depth - deep / 2, depth + deep / 2];
  return painted(
    [
      pointIn(frame, [left, height, near]),
      pointIn(frame, [right, height, near]),
      pointIn(frame, [right, height, far]),
      pointIn(frame, [left, height, far]),
    ],
    facing,
    paint,
    [
      [left, near],
      [right, near],
      [right, far],
      [left, far],
    ],
  );
};

export const box = (
  frame: Frame,
  center: Vector,
  [width, tall, deep]: Vector,
  paint: Paint,
  hidden: readonly Side[] = [],
): Surface[] => {
  const [side, height, depth] = center;
  const sideways: Frame = { ...frame, right: frame.out, out: frame.right };
  const backwards: Frame = { ...frame, out: opposite(frame.out) };
  const other: Frame = { ...frame, right: frame.out, out: opposite(frame.right) };
  const faces: Record<Side, Surface> = {
    front: panel(frame, [side, height, depth + deep / 2], [width, tall], paint),
    back: panel(backwards, [side, height, -(depth - deep / 2)], [width, tall], paint),
    right: panel(sideways, [depth, height, side + width / 2], [deep, tall], paint),
    left: panel(other, [depth, height, -(side - width / 2)], [deep, tall], paint),
    top: sheet(frame, [side, height + tall / 2, depth], [width, deep], paint),
    bottom: sheet(frame, [side, height - tall / 2, depth], [width, deep], paint, DOWN),
  };
  return (Object.keys(faces) as Side[])
    .filter((face) => !hidden.includes(face))
    .map((face) => faces[face]);
};

export const shadow = (
  frame: Frame,
  [side, , depth]: Vector,
  [width, deep]: readonly [number, number],
  strength = 0.6,
): Surface[] => {
  const spread = 0.4;
  const height = 0.008;
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  const ring = (extra: number) =>
    corners.map(([x, z]) =>
      pointIn(frame, [side + x * (width / 2 + extra), height, depth + z * (deep / 2 + extra)]),
    );
  const [inner, outer] = [ring(0), ring(spread)];
  const under: Surface = {
    points: inner,
    facing: UP,
    part: "shade",
    color: [0, 0, 0],
    shades: inner.map(() => strength),
  };
  const around = corners.flatMap((_, index): Surface[] => {
    const next = (index + 1) % corners.length;
    const [a, b, c, d] = [inner[index], inner[next], outer[next], outer[index]];
    if (!a || !b || !c || !d) return [];
    return [
      {
        points: [a, b, c, d],
        facing: UP,
        part: "shade",
        color: [0, 0, 0],
        shades: [strength, strength, 0, 0],
      },
    ];
  });
  return [under, ...around];
};
