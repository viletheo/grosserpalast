import { bendPoint, mixPoints, pointAt } from "../../space/rules/path.js";
import { opposite, rightOf } from "../../space/rules/vector.js";
import type { Edges, PathPoint } from "../../space/types/path.js";
import type { Vector } from "../../space/types/vector.js";
import { DOWN, UP } from "../constants/directions.js";
import { FLOOR_LANES, GEOMETRY } from "../constants/geometry.js";
import type { Hall, HallLook, Stop } from "../types/strip.js";
import type { Frame, Look, Rgb, Surface, Uv } from "../types/surface.js";
import type { Relief, WallShape } from "../types/wall.js";
import { facingOf } from "./face.js";
import { fade } from "./light.js";
import { pairsOf } from "./outline.js";
import { spansIn } from "./rail.js";
import { pointIn } from "./solids.js";
import { quads, shell, under } from "./surfaces.js";
import { trailColor, uvOf } from "./trail.js";
import { dressWall } from "./walls.js";

export const laneAt = ({ left, right }: Stop, lane: number): number => {
  const share = FLOOR_LANES[lane] ?? 0;
  return share * (share < 0 ? left : right);
};

export const lanes = (
  stops: readonly Stop[],
  look: Look,
  heightOf: (stop: Stop, lane: number) => number,
  hint: Vector,
  colorOf: (side: number) => Rgb,
  dark: number,
  stretch = 1,
  glow?: number,
): Surface[] =>
  FLOOR_LANES.slice(1).flatMap((_, lane) =>
    stops.slice(1).map((next, index): Surface => {
      const stop = stops[index] ?? next;
      const corners = (
        [
          [lane, stop],
          [lane, next],
          [lane + 1, next],
          [lane + 1, stop],
        ] as const
      ).map(([which, own]) => {
        const side = laneAt(own, which);
        return { side, own, which, edge: (side < 0 ? own.left : own.right) - Math.abs(side) };
      });
      const points = corners.map(({ side, own, which }) =>
        bendPoint(own.point, side, heightOf(own, which)),
      );
      return {
        points,
        facing: facingOf(points, hint),
        part: look.part,
        solid: true,
        color: look.color,
        colors: corners.map(({ side }) => colorOf(side)),
        uvs: corners.map(({ side, own }): Uv => uvOf(look, side, own.along * stretch)),
        shades: corners.map(({ edge }) => (glow === undefined ? fade(edge, 0.9, dark) : 1)),
        ...(glow === undefined ? {} : { glow }),
      };
    }),
  );

export const sideShape = ({ stops, first, last }: Hall, side: -1 | 1): WallShape => {
  const halfOf = ({ left, right }: Stop) => (side === -1 ? left : right);
  return {
    count: stops.length,
    first,
    last,
    at: (index, inset, height) => {
      const stop = stops[index];
      return stop ? bendPoint(stop.point, side * (halfOf(stop) - inset), height) : [0, 0, 0];
    },
    inwards: (index) => {
      const [from, to] = [stops[index], stops[index + 1]];
      if (!from || !to) return [0, 0, 0];
      const right = rightOf(mixPoints(from.point, to.point, 0.5).forward);
      return side === 1 ? opposite(right) : right;
    },
    along: (index) => stops[index]?.along ?? 0,
  };
};

export const reliefOf = (stops: readonly Stop[], hand: 0 | 1): Relief => ({
  ...(stops[0]?.insets ? { insets: stops.map(({ insets }) => insets?.[hand] ?? []) } : {}),
  ...(stops[0]?.hedges
    ? { hedges: stops.map(({ hedges }) => hedges?.[hand] ?? { top: 0, depths: [] }) }
    : {}),
});

export const hall = (own: Hall, look: HallLook): Surface[] => {
  const { floor, trail, stripe, ceiling, panels, wall, isStepped } = look;
  const stops = own.stops.slice(own.first, own.last + 1);
  const isSky = wall.barrier !== null;
  const isRough = stops[0]?.drops !== undefined;
  const levels = stops.slice(1).flatMap((to, index) => {
    const from = stops[index] ?? to;
    const isLevel = Math.abs(to.point.position[1] - from.point.position[1]) < 1e-4;
    return isStepped && !isLevel ? [] : [[from, to] as const];
  });
  const walls = ([-1, 1] as const).flatMap((side, index) => {
    const shape = sideShape(own, side);
    const hand = index === 0 ? 0 : 1;
    const places = Array.from({ length: own.last - own.first + 1 }, (_, step) => own.first + step);
    return [
      ...dressWall(shape, wall, reliefOf(own.stops, hand)),
      ...(isSky
        ? []
        : shell({
            inner: places.map((place) => shape.at(place, 0, 0)),
            outer: pairsOf(places.map((place) => shape.at(place, -GEOMETRY.wall, 0))),
            inwards: spansIn(shape).map(shape.inwards),
            height: wall.height,
            skins: [],
          })),
    ];
  });
  return [
    ...levels.flatMap((pair) =>
      lanes(pair, floor, () => 0, UP, (side) => trailColor(floor, trail, Math.abs(side)), 0.55),
    ),
    ...lanes(
      stops,
      ceiling,
      ({ drops }, lane) => wall.height - (drops?.[lane] ?? 0),
      DOWN,
      () => ceiling.color,
      isRough ? 1 : 0.55,
      panels,
      isSky ? 1 : undefined,
    ),
    ...(stripe
      ? levels.flatMap((pair) => {
          const line = (side: number) => pair.map(({ point }) => bendPoint(point, side, 0.006));
          return quads(line(-0.08), line(0.08), () => ({
            facing: UP,
            part: "plain",
            color: stripe,
            solid: false,
          }));
        })
      : []),
    ...walls,
    ...stops.slice(1).map((next, index) => {
      const { point, left, right } = stops[index] ?? next;
      return under([
        bendPoint(point, -left, 0),
        bendPoint(next.point, -next.left, 0),
        bendPoint(next.point, next.right, 0),
        bendPoint(point, right, 0),
      ]);
    }),
  ];
};

export const flight = (
  path: readonly PathPoint[],
  edges: readonly Edges[],
  tread: Look,
  nosing: Rgb,
  step: Rgb,
): Surface[] => {
  const rising = (path.at(-1)?.position[1] ?? 0) > (path[0]?.position[1] ?? 0);
  const at = (point: PathPoint, side: number, level: number): Vector => {
    const [x, , z] = bendPoint(point, side, 0);
    return [x, level, z];
  };
  const levels = path
    .slice(1)
    .map(({ position }, index) => ((path[index]?.position[1] ?? position[1]) + position[1]) / 2);
  return path.flatMap((point, index): Surface[] => {
    const next = path[index + 1];
    const [left, right] = edges[index] ?? [0, 0];
    const across = (from: PathPoint, to: PathPoint, low: number, high: number): Vector[] => [
      at(from, -left, low),
      at(from, right, low),
      at(to, right, high),
      at(to, -left, high),
    ];
    const below = levels[index - 1] ?? point.position[1];
    const above = levels[index] ?? point.position[1];
    const climbs = Math.abs(above - below) > 1e-4;
    const riser: Surface[] = climbs
      ? [
          {
            points: across(point, point, below, above),
            facing: above > below ? opposite(point.forward) : point.forward,
            part: "plain",
            solid: false,
            color: step,
          },
        ]
      : [];
    if (!next || Math.abs(next.position[1] - point.position[1]) < 1e-4) return riser;
    const flat = (from: PathPoint, to: PathPoint, look: Look): Surface => {
      const points = across(from, to, above, above);
      return {
        points,
        facing: UP,
        part: look.part,
        solid: false,
        color: look.color,
        uvs: points.map(([x, , z]) => [x / look.scale, z / look.scale] as const),
      };
    };
    const [ahead, behind] = [next.position[1], point.position[1]];
    const ramp: Surface = {
      points: across(point, next, behind, ahead),
      facing: UP,
      part: "hull",
      solid: true,
      color: step,
    };
    const edge = pointAt([point, next], rising ? 0.14 : 0.86);
    const front: Look = { part: "plain", color: nosing, scale: 1 };
    return [
      ...riser,
      ramp,
      flat(point, edge, rising ? front : tread),
      flat(edge, next, rising ? tread : front),
    ];
  });
};

export const stripe = (frame: Frame, length: number, color: Rgb): Surface[] => [
  {
    points: [
      pointIn(frame, [-0.08, 0.006, 0]),
      pointIn(frame, [0.08, 0.006, 0]),
      pointIn(frame, [0.08, 0.006, length]),
      pointIn(frame, [-0.08, 0.006, length]),
    ],
    facing: UP,
    part: "plain",
    color,
  },
];
