import type { Vector } from "../../space/types/vector.js";
import { DOWN, UP } from "../constants/directions.js";
import { GEOMETRY } from "../constants/geometry.js";
import { PAINT } from "../constants/paint.js";
import type { Baked, Lighting, Look, Surface } from "../types/surface.js";
import { lightAt } from "./light.js";
import { painted } from "./solids.js";
import { add, opposite, raise } from "../../space/rules/vector.js";

export const quads = (
  first: readonly Vector[],
  second: readonly Vector[],
  look: (index: number) => Omit<Surface, "points">,
): Surface[] =>
  first.slice(1).flatMap((next, index) => {
    const [from, to, across] = [first[index], second[index], second[index + 1]];
    return from && to && across ? [{ ...look(index), points: [from, next, across, to] }] : [];
  });

export const shell = ({
  inner,
  outer,
  inwards,
  height,
  skins,
}: {
  readonly inner: readonly Vector[];
  readonly outer: readonly (readonly [from: Vector, to: Vector])[];
  readonly inwards: readonly Vector[];
  readonly height: number;
  readonly skins: readonly (Look | null)[];
}): Surface[] => {
  const bottom = -GEOMETRY.thickness;
  return outer.flatMap(([from, to], index): Surface[] => {
    const [near, far] = [inner[index], inner[index + 1]];
    if (!near || !far) return [];
    const dull = (points: readonly Vector[], facing: Vector, glow: number): Surface => ({
      points,
      facing,
      part: "plain",
      color: PAINT.outside,
      glow,
      solid: false,
    });
    const inside = inwards[index] ?? UP;
    const upright = (a: Vector, b: Vector, low: number, high: number) => [
      raise(a, low),
      raise(b, low),
      raise(b, high),
      raise(a, high),
    ];
    const look = skins[index];
    const length = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const face: Surface = look
      ? {
          ...painted(upright(from, to, 0, height), opposite(inside), look, [
            [0, 0],
            [length, 0],
            [length, height],
            [0, height],
          ]),
          solid: false,
        }
      : dull(upright(from, to, bottom, height), opposite(inside), 0.7);
    return [
      face,
      dull([near, far, to, from].map((point) => raise(point, height)), UP, 1.5),
      dull([near, far, to, from].map((point) => raise(point, bottom)), DOWN, 0.5),
      dull(upright(near, far, bottom, 0), inside, 0.5),
    ];
  });
};

export const under = (points: readonly Vector[]): Surface => ({
  points: points.map((point) => raise(point, -GEOMETRY.thickness)),
  facing: DOWN,
  part: "plain",
  color: PAINT.outside,
  glow: 0.5,
  solid: false,
});

export const bake = (surfaces: readonly Surface[], lighting: Lighting): Baked[] =>
  surfaces.map(({ points, facing, part, color, colors, uvs, shades, normals, alphas, glow, solid }) => ({
    points,
    facing,
    part,
    ...(uvs ? { uvs } : {}),
    ...(solid === undefined ? {} : { solid }),
    ...(alphas ? { blends: true } : {}),
    tints: points.map((point, index) => {
      const shade = shades?.[index] ?? 1;
      if (part === "shade") return [0, 0, 0, shade] as const;
      const own = colors?.[index] ?? color;
      const normal = normals?.[index] ?? facing;
      const [red, green, blue] =
        glow === undefined
          ? lightAt(add(point, normal, 0.02), normal, lighting)
          : [glow, glow, glow];
      return [
        Math.min(1, own[0] * red * shade),
        Math.min(1, own[1] * green * shade),
        Math.min(1, own[2] * blue * shade),
        alphas?.[index] ?? 1,
      ] as const;
    }),
  }));

export const base = (points: readonly Vector[]): Surface[] => [under(points)];

export const lid = (points: readonly Vector[], { part, color }: Look): Surface[] => [
  { points, facing: DOWN, part, color, glow: 1 },
];
