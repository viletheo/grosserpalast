import type { Vector } from "../../space/types/vector.js";
import { DOWN, UP } from "../constants/directions.js";
import { GEOMETRY, HEDGE_LEVELS, WALL_LEVELS } from "../constants/geometry.js";
import { PAINT } from "../constants/paint.js";
import type { Barrier } from "../types/fitting.js";
import type { Look, Surface } from "../types/surface.js";
import type { Rail, Relief, Row, WallLine, WallLook, WallShape } from "../types/wall.js";
import { add, opposite } from "../../space/rules/vector.js";
import { crossOf, facingOf } from "./face.js";
import { fade } from "./light.js";
import { shapeOfLine, shapeOfRail, spansIn } from "./rail.js";
import { shell } from "./surfaces.js";

export const band = (
  shape: WallShape,
  rows: readonly Row[],
  look: Look,
  shadeOf: (height: number) => number,
  glow?: number,
  isSmooth = false,
): Surface[] => {
  const pointAt = (index: number, row: number) => {
    const { inset, height } = rows[row] ?? { inset: () => 0, height: () => 0 };
    return shape.at(index, inset(index), height(index));
  };
  const normals = isSmooth
    ? rows.map((_, row) =>
        Array.from({ length: shape.count }, (_, index) =>
          crossOf(
            add(
              pointAt(Math.min(shape.count - 1, index + 1), row),
              pointAt(Math.max(0, index - 1), row),
              -1,
            ),
            add(
              pointAt(index, Math.min(rows.length - 1, row + 1)),
              pointAt(index, Math.max(0, row - 1)),
              -1,
            ),
            shape.inwards(Math.min(shape.count - 2, index)),
          ),
        ),
      )
    : [];
  return rows.slice(1).flatMap((top, row) => {
    const bottom = rows[row] ?? top;
    return spansIn(shape).map((index): Surface => {
      const corners = [
        [index, bottom],
        [index + 1, bottom],
        [index + 1, top],
        [index, top],
      ] as const;
      const points = corners.map(([place, { inset, height }]) =>
        shape.at(place, inset(place), height(place)),
      );
      return {
        points,
        facing: facingOf(points, shape.inwards(index)),
        part: look.part,
        solid: true,
        color: look.color,
        uvs: corners.map(
          ([place, { height }]) =>
            [shape.along(place) / look.scale, height(place) / look.scale] as const,
        ),
        shades: corners.map(([place, { height }]) => shadeOf(height(place))),
        ...(isSmooth
          ? {
              normals: corners.map(
                ([place], corner) =>
                  normals[corner < 2 ? row : row + 1]?.[place] ?? shape.inwards(index),
              ),
            }
          : {}),
        ...(glow === undefined ? {} : { glow }),
      };
    });
  });
};

export const solidWall = (
  shape: WallShape,
  { look, height }: WallLook,
  insets?: Relief["insets"],
): Surface[] => {
  const rows = WALL_LEVELS.map((level, row): Row => ({
    height: () => level * height,
    inset: (index) => insets?.[index]?.[row] ?? 0,
  }));
  const isRough = insets !== undefined;
  return band(
    shape,
    rows,
    look,
    (at) => fade(isRough ? at : Math.min(at, (height - at) * 0.8), 0.75, 0.5),
    undefined,
    isRough,
  );
};

export const openWall = (
  shape: WallShape,
  { look: wall, height }: WallLook,
  { height: low, base, depth, look, top }: Barrier,
  hedges?: Relief["hedges"],
): Surface[] => {
  const edge = (index: number) => hedges?.[index]?.top ?? low;
  const deep = (step: number) => (index: number) => hedges?.[index]?.depths[step] ?? depth;
  const front = HEDGE_LEVELS.map(
    (level, step): Row => ({ inset: deep(step), height: (index) => edge(index) * level }),
  );
  const ends = [
    ...(shape.first === 0 ? [[0, 1]] : []),
    ...(shape.last === shape.count - 1 ? [[shape.count - 1, shape.count - 2]] : []),
  ].map(([place = 0, next = 0]): Surface => {
    const points = [
      shape.at(place, 0, 0),
      shape.at(place, depth, 0),
      shape.at(place, depth, low),
      shape.at(place, 0, low),
    ];
    const [here, there] = [shape.at(place, 0, 0), shape.at(next, 0, 0)];
    return {
      points,
      facing: facingOf(points, [here[0] - there[0], 0, here[2] - there[2]]),
      part: look.part,
      color: look.color,
      uvs: [
        [0, 0],
        [depth / look.scale, 0],
        [depth / look.scale, low / look.scale],
        [0, low / look.scale],
      ],
    };
  });
  const cap = spansIn(shape).map((index): Surface => {
    const corners = [
      [index, 0],
      [index + 1, 0],
      [index + 1, 1],
      [index, 1],
    ] as const;
    return {
      points: corners.map(([place, inner]) =>
        shape.at(place, inner * deep(HEDGE_LEVELS.length - 1)(place), edge(place)),
      ),
      facing: UP,
      part: top.part,
      color: top.color,
      uvs: corners.map(
        ([place, inner]) =>
          [shape.along(place) / top.scale, (inner * depth) / top.scale] as const,
      ),
    };
  });
  const open: Row[] = [
    { inset: () => 0, height: edge },
    { inset: () => 0, height: () => height },
  ];
  const back: Row[] = [
    { inset: () => 0, height: () => -base },
    { inset: () => 0, height: () => 0 },
    { inset: () => 0, height: edge },
  ];
  const behind = { ...shape, inwards: (index: number) => opposite(shape.inwards(index)) };
  return [
    ...band(shape, front, look, (at) => fade(at, 0.5, 0.55)),
    ...band(shape, open, wall, () => 1, 1),
    ...band(behind, back, look, (at) => fade(at, 0.5, 0.55)).map((surface) => ({
      ...surface,
      solid: false,
    })),
    ...cap,
    ...ends,
  ];
};

export const trimsAlong = (shape: WallShape, height: number): Surface[] => {
  const { baseboard } = GEOMETRY;
  const out = 0.03;
  const strip = (
    low: readonly [inset: number, height: number],
    high: readonly [inset: number, height: number],
    facing: (index: number) => Vector,
  ) =>
    spansIn(shape).map((index): Surface => ({
      points: [
        shape.at(index, ...low),
        shape.at(index + 1, ...low),
        shape.at(index + 1, ...high),
        shape.at(index, ...high),
      ],
      facing: facing(index),
      part: "plain",
      solid: false,
      color: PAINT.black,
    }));
  return [
    ...strip([out, 0], [out, baseboard], shape.inwards),
    ...strip([0, baseboard], [out, baseboard], () => UP),
    ...strip([out, height - 0.05], [out, height], shape.inwards),
    ...strip([0, height - 0.05], [out, height - 0.05], () => DOWN),
  ];
};

export const trims = (rail: Rail, height: number): Surface[] =>
  trimsAlong(shapeOfRail(rail), height);

export const dressWall = (
  shape: WallShape,
  wall: WallLook,
  { insets, hedges }: Relief,
): Surface[] => [
  ...(wall.barrier
    ? openWall(shape, wall, wall.barrier, hedges)
    : solidWall(shape, wall, insets)),
  ...(wall.trims ? trimsAlong(shape, wall.height) : []),
];

export const wall = (own: WallLine, look: WallLook): Surface[] => {
  const shape = shapeOfLine(own);
  const { line, first, last, outer, skins } = own;
  return [
    ...dressWall(shape, look, own),
    ...(outer
      ? shell({
          inner: line.slice(first, last + 1),
          outer,
          inwards: spansIn(shape).map(shape.inwards),
          height: look.height,
          skins: outer.map((_, index) => (skins?.[index] ? look.look : null)),
        })
      : []),
  ];
};
