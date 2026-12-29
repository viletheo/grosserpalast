import { bendPoint } from "../../space/rules/path.js";
import { opposite, rightOf } from "../../space/rules/vector.js";
import type { Edges } from "../../space/types/path.js";
import type { Vector } from "../../space/types/vector.js";
import { DOWN, UP } from "../constants/directions.js";
import { FLOOR_LANES, GEOMETRY, WALL_LEVELS } from "../constants/geometry.js";
import { SUNS } from "../constants/outdoors.js";
import type { Gap, QuiltPoint, Run, RunLook, Station } from "../types/strip.js";
import type { Surface } from "../types/surface.js";
import { fade } from "./light.js";
import { pairsOf } from "./outline.js";
import { quilt, smoothNormals } from "./quilt.js";
import { spansIn } from "./rail.js";
import { glowing } from "./shapes.js";
import { frameFacing, panel } from "./solids.js";
import { flight } from "./strips.js";
import { shell, under } from "./surfaces.js";

export const isLevel = (
  stations: readonly Pick<Station, "point">[],
  row: number,
): boolean => {
  const [from, to] = [stations[row], stations[row + 1]];
  return !from || !to || Math.abs(from.point.position[1] - to.point.position[1]) < 1e-4;
};

export const run = (
  { stations, first, last, height: tall, isOpen, ...covers }: Run,
  look: RunLook,
): Surface[] => {
  const rows = spansIn({ first, last });
  const isShown = (row: number) => row >= first && row < last;
  const isFlat = (row: number) => isLevel(stations, row);
  const floor = stations.map(({ point, half, along }) =>
    FLOOR_LANES.map((share): QuiltPoint => {
      const side = share * half;
      return {
        point: bendPoint(point, side, 0),
        normal: UP,
        across: side,
        along,
        shade: fade(half - Math.abs(side), 0.9, 0.55),
        side,
      };
    }),
  );
  const steps = rows.flatMap((row): Surface[] => {
    const isStart = !isFlat(row) && (row === 0 || isFlat(row - 1));
    if (!isStart) return [];
    const end = stations.findIndex((_, index) => index > row && isFlat(index));
    const climb = stations.slice(row, end < 0 ? undefined : end + 1);
    return flight(
      climb.map(({ point }) => point),
      climb.map(({ half }): Edges => [half, half]),
      look.tread,
      look.nosing,
      look.riser,
    );
  });

  const walls = ([-1, 1] as const).flatMap((side, index) => {
    const hand = index === 0 ? 0 : 1;
    const inwards = (row: number): Vector => {
      const right = rightOf(stations[row]?.point.forward ?? [0, 0, 1]);
      return side === 1 ? opposite(right) : right;
    };
    const crest = ({ banks }: Station) => banks[hand].crest;
    const points = stations.map((station) =>
      WALL_LEVELS.map((level, column) =>
        bendPoint(
          station.point,
          side * (station.half - (station.banks[hand].insets[column] ?? 0)),
          level * crest(station),
        ),
      ),
    );
    const normals = smoothNormals(points, inwards);
    const face = stations.map((station, row) =>
      WALL_LEVELS.map((level, column): QuiltPoint => {
        const height = level * crest(station);
        const above = isOpen || station.isRough ? 9 : (station.height - height) * 0.8;
        return {
          point: points[row]?.[column] ?? [0, 0, 0],
          normal: normals[row]?.[column] ?? inwards(row),
          across: station.along,
          along: height,
          shade: fade(Math.min(height, above), 0.75, 0.5),
          side: 9,
        };
      }),
    );
    const cap = stations.map((station, row) =>
      [0, 1].map((inner): QuiltPoint => {
        const height = crest(station);
        const inset = station.banks[hand].insets.at(-1) ?? 0;
        return {
          point: inner
            ? (points[row]?.at(-1) ?? [0, 0, 0])
            : bendPoint(station.point, side * station.half, height),
          normal: UP,
          across: station.along,
          along: height + (1 - inner) * inset,
          shade: 1,
          side: 9,
        };
      }),
    );
    const sky = rows.flatMap((row): Surface[] => {
      const [from, to] = [stations[row], stations[row + 1]];
      if (!from || !to) return [];
      return [
        {
          points: [
            bendPoint(from.point, side * from.half, crest(from)),
            bendPoint(to.point, side * to.half, crest(to)),
            bendPoint(to.point, side * to.half, to.height),
            bendPoint(from.point, side * from.half, from.height),
          ],
          facing: inwards(row),
          part: look.sky,
          solid: true,
          color: [1, 1, 1],
          glow: 1,
        },
      ];
    });
    const back = stations.map((station, row) =>
      [-look.base, 0, crest(station)].map(
        (height): QuiltPoint => ({
          point: bendPoint(station.point, side * station.half, height),
          normal: opposite(inwards(row)),
          across: station.along,
          along: height,
          shade: fade(height, 0.75, 0.5),
          side: 9,
        }),
      ),
    );
    const line = stations.map(({ point, half }) => bendPoint(point, side * half, 0));
    const outer = stations.map(({ point, half }) =>
      bendPoint(point, side * (half + GEOMETRY.wall), 0),
    );
    return [
      ...quilt(face, look.wall, undefined, covers.walls[hand], isShown),
      ...(isOpen ? [...quilt(cap, look.wall, UP, covers.caps[hand], isShown), ...sky] : []),
      ...(isOpen
        ? quilt(back, look.wall, undefined, covers.backs[hand], isShown).map((surface) => ({
            ...surface,
            solid: false,
          }))
        : shell({
            inner: line.slice(first, last + 1),
            outer: pairsOf(outer.slice(first, last + 1)),
            inwards: rows.map(inwards),
            height: tall,
            skins: rows.map(() => (look.isCrowned ? look.crest : null)),
          })),
    ];
  });

  const lid = stations.map(({ point, half, height, drops, along, isRough }) =>
    FLOOR_LANES.map((share, lane) => {
      const side = share * half;
      const edge = half - Math.abs(side);
      return {
        side,
        edge,
        along,
        isRough,
        point: bendPoint(point, side, height - (drops[lane] ?? 0)),
      };
    }),
  );
  const lidNormals = smoothNormals(
    lid.map((line) => line.map(({ point }) => point)),
    () => DOWN,
  );
  const ceiling = isOpen
    ? rows.flatMap((row): Surface[] => {
        const [from, to] = [stations[row], stations[row + 1]];
        if (!from || !to) return [];
        return [
          {
            points: [
              bendPoint(from.point, -from.half, from.height),
              bendPoint(to.point, -to.half, to.height),
              bendPoint(to.point, to.half, to.height),
              bendPoint(from.point, from.half, from.height),
            ],
            facing: DOWN,
            part: look.sky,
            solid: true,
            color: [1, 1, 1],
            glow: 1,
          },
        ];
      })
    : quilt(
        lid.map((line, row) =>
          line.map(({ side, edge, along, isRough, point }, column) => ({
            point,
            normal: lidNormals[row]?.[column] ?? DOWN,
            across: side,
            along,
            shade: isRough ? 1 : fade(edge, 0.9, 0.55),
            side: 9,
          })),
        ),
        look.ceiling,
        DOWN,
        covers.ceiling,
        isShown,
      );

  const top =
    isOpen || !look.isCrowned
      ? []
      : rows.flatMap((row): Surface[] => {
          const [from, to] = [stations[row], stations[row + 1]];
          if (!from || !to) return [];
          const level = Math.max(from.height, to.height) + 0.05;
          return [
            {
              points: [
                bendPoint(from.point, -from.half, level),
                bendPoint(to.point, -to.half, level),
                bendPoint(to.point, to.half, level),
                bendPoint(from.point, from.half, level),
              ],
              facing: UP,
              part: "plain",
              color: look.crest.color,
              glow: 0.7 * (SUNS[look.sky].ambient[1] + SUNS[look.sky].direct[1]),
              solid: false,
            },
          ];
        });

  const base = rows.flatMap((row): Surface[] => {
    const [from, to] = [stations[row], stations[row + 1]];
    if (!from || !to) return [];
    return [
      under([
        bendPoint(from.point, -from.half, 0),
        bendPoint(to.point, -to.half, 0),
        bendPoint(to.point, to.half, 0),
        bendPoint(from.point, from.half, 0),
      ]),
    ];
  });
  return [
    ...quilt(floor, look.floor, UP, covers.floor, (row) => isShown(row) && isFlat(row)),
    ...steps,
    ...walls,
    ...ceiling,
    ...top,
    ...base,
  ];
};

export const facade = (
  before: Gap,
  after: Gap,
  look: RunLook,
  isOpen: boolean,
): Surface[] => {
  const isExit = after.height * after.half > before.height * before.half;
  const [small, large] = isExit ? [before, after] : [after, before];
  const { forward, position } = large.point;
  const frame = frameFacing(position, isExit ? forward : opposite(forward));
  const wide = Math.max(small.half, large.half);
  const crest = isOpen ? Math.min(look.tall, large.height) : large.height;
  const side = wide - small.half;
  return [
    ...(side > 0.01
      ? [-1, 1].map((hand) =>
          panel(
            frame,
            [hand * (small.half + side / 2), small.height / 2, 0],
            [side, small.height],
            look.crest,
          ),
        )
      : []),
    ...(crest > small.height
      ? [
          panel(
            frame,
            [0, (small.height + crest) / 2, 0],
            [wide * 2, crest - small.height],
            look.crest,
          ),
        ]
      : []),
    ...(isOpen && large.height > crest
      ? glowing(
          [
            panel(frame, [0, (crest + large.height) / 2, 0], [wide * 2, large.height - crest], {
              part: look.sky,
              color: [1, 1, 1],
              scale: 1,
            }),
          ],
          1,
        )
      : []),
  ].map((surface) => ({ ...surface, solid: true }));
};
