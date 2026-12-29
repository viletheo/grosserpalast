import { bendPoint } from "../../space/rules/path.js";
import { opposite } from "../../space/rules/vector.js";
import type { PathPoint } from "../../space/types/path.js";
import type { Vector } from "../../space/types/vector.js";
import { DOWN, UP } from "../constants/directions.js";
import type { Edges } from "../../space/types/path.js";
import type { Patch } from "../types/patch.js";
import type { Frame, Look, Rgb, Surface } from "../types/surface.js";
import { facesOf, gridCorners } from "./patches.js";
import { pointIn } from "./solids.js";

export type Pane = {
  readonly at: Frame;
  readonly line: readonly (readonly [side: number, ahead: number])[];
  readonly low: readonly number[];
  readonly high: readonly number[];
  readonly along: readonly number[];
  readonly foot: readonly number[];
  readonly back: boolean;
  readonly plain?: boolean;
};

export type SkinPatch = Patch & {
  readonly place: readonly [u: number, v: number];
  readonly covers?: readonly number[];
  readonly size?: number;
};

export const spreadSkin = (patch: SkinPatch, look: Look, facing: Vector): Surface[] => {
  const { at, pieces, shades, heights, slopes, place, covers, size = 1 } = patch;
  const corners = [...gridCorners(), ...pieces.flat()].map(([side, ahead]) => [side * size, ahead * size] as const);
  return facesOf(patch).flatMap((face): Surface[] => {
    const own = face.map((index) => ({ index, spot: corners[index] ?? ([0, 0] as const) }));
    if (covers && own.every(({ index }) => (covers[index] ?? 0) < 0.01)) return [];
    const lift = covers ? 0.004 : 0;
    return [
      {
        points: own.map(({ index, spot: [side, ahead] }) =>
          pointIn(at, [-side, (heights?.[index] ?? 0) + lift, ahead]),
        ),
        facing,
        part: look.part,
        solid: !covers,
        color: look.color,
        uvs: own.map(({ spot: [side, ahead] }) => [place[0] + side, place[1] + ahead] as const),
        shades: own.map(({ index }) => shades[index] ?? 1),
        ...(covers ? { alphas: own.map(({ index }) => covers[index] ?? 0) } : {}),
        ...(slopes
          ? {
              normals: own.map(({ index }): Vector => {
                const [side, ahead] = slopes[index] ?? [0, 0];
                const up = Math.sqrt(Math.max(0.05, 1 - side * side - ahead * ahead)) * facing[1];
                const { right, out } = at;
                return [
                  -right[0] * side + out[0] * ahead,
                  up,
                  -right[2] * side + out[2] * ahead,
                ];
              }),
            }
          : {}),
      },
    ];
  });
};

export const ground = (patch: SkinPatch, look: Look): Surface[] => spreadSkin(patch, look, UP);

export const soffit = (patch: SkinPatch, look: Look): Surface[] =>
  spreadSkin(patch, look, DOWN).map((surface) => ({ ...surface, solid: false }));

export const pane = (own: Pane, look: Look, solid = true): Surface[] => {
  const { at, line, low, high, along, foot, back, plain = false } = own;
  const spots = line.map(([side, ahead]) => [side, ahead] as const);
  const wayOf = (index: number): Vector => {
    const [here, next] = [spots[index] ?? [0, 0], spots[index + 1] ?? [0, 0]];
    const [dx, dz] = [next[0] - here[0], next[1] - here[1]];
    const length = Math.hypot(dx, dz) || 1;
    const turn = back ? -1 : 1;
    const zero = pointIn(at, [0, 0, 0]);
    const tip = pointIn(at, [(-dz / length) * turn, 0, (dx / length) * turn]);
    return [tip[0] - zero[0], 0, tip[2] - zero[2]];
  };
  return spots.slice(1).flatMap((next, index): Surface[] => {
    const here = spots[index] ?? next;
    const [l0, l1, h0, h1] = [low[index] ?? 0, low[index + 1] ?? 0, high[index] ?? 0, high[index + 1] ?? 0];
    const tall = Math.max(h0 - l0, h1 - l1);
    if (tall < 0.004) return [];
    const facing = wayOf(index);
    const smooth = (which: number): Vector => {
      const [one, two] = [wayOf(Math.max(0, which - 1)), wayOf(Math.min(spots.length - 2, which))];
      const close = one[0] * two[0] + one[2] * two[2] > 0.8;
      if (!close) return facing;
      const sum: Vector = [one[0] + two[0], 0, one[2] + two[2]];
      const length = Math.hypot(sum[0], sum[2]) || 1;
      return [sum[0] / length, 0, sum[2] / length];
    };
    const [first, second] = [smooth(index), smooth(index + 1)];
    const rows = plain ? 1 : Math.max(1, Math.round(tall / 0.62));
    return Array.from({ length: rows }, (_, row): Surface => {
      const at0 = (t: number) => l0 + (h0 - l0) * t;
      const at1 = (t: number) => l1 + (h1 - l1) * t;
      const [t, u] = [row / rows, (row + 1) / rows];
      const [a, b] = [along[index] ?? 0, along[index + 1] ?? 0];
      const [f0, f1] = [foot[index] ?? 0, foot[index + 1] ?? 0];
      return {
        points: [
          pointIn(at, [here[0], at0(t), here[1]]),
          pointIn(at, [next[0], at1(t), next[1]]),
          pointIn(at, [next[0], at1(u), next[1]]),
          pointIn(at, [here[0], at0(u), here[1]]),
        ],
        facing,
        part: look.part,
        solid,
        color: look.color,
        uvs: [
          [a, at0(t) - f0],
          [b, at1(t) - f1],
          [b, at1(u) - f1],
          [a, at0(u) - f0],
        ],
        normals: [first, second, second, first],
      };
    });
  });
};

export const NOSE = [
  [0, 0],
  [0.017, 0.008],
  [0.026, 0.024],
  [0.024, 0.042],
  [0, 0.056],
] as const;

export const treads = (
  path: readonly PathPoint[],
  edges: readonly Edges[],
  tread: Look,
  riser: Look,
  nose: Rgb | null,
): Surface[] => {
  const rises = (path.at(-1)?.position[1] ?? 0) > (path[0]?.position[1] ?? 0);
  const line = rises ? path : [...path].reverse().map((point) => ({ ...point, forward: opposite(point.forward) }));
  const sides = rises ? edges : [...edges].reverse().map(([left, right]): Edges => [right, left]);
  const at = (point: PathPoint, side: number, level: number, ahead = 0): Vector => {
    const [x, , z] = bendPoint(point, side, 0);
    return [x + point.forward[0] * ahead, level, z + point.forward[2] * ahead];
  };
  const lip = 0.022;
  return line.slice(1).flatMap((next, index): Surface[] => {
    const point = line[index] ?? next;
    const [left, right] = sides[index] ?? [0, 0];
    const [low, high] = [point.position[1], next.position[1]];
    const wide = left + right;
    const deep = Math.hypot(next.position[0] - point.position[0], next.position[2] - point.position[2]);
    const cells = Math.max(1, Math.round(wide / 0.7));
    const parts = Array.from({ length: cells }, (_, cell) => {
      const [a, b] = [-left + (wide * cell) / cells, -left + (wide * (cell + 1)) / cells];
      return [a, b] as const;
    });
    const back = opposite(point.forward);
    return [
      {
        points: [at(point, -left, low), at(point, right, low), at(next, right, high), at(next, -left, high)],
        facing: UP,
        part: "hull",
        solid: true,
        color: [0, 0, 0],
      },
      ...parts.flatMap(([a, b]): Surface[] => [
        {
          points: [at(point, a, high, -lip), at(point, b, high, -lip), at(next, b, high), at(next, a, high)],
          facing: UP,
          part: tread.part,
          solid: false,
          color: tread.color,
          uvs: [
            [index * deep, a],
            [index * deep, b],
            [(index + 1) * deep, b],
            [(index + 1) * deep, a],
          ],
          shades: [1, 1, 0.72, 0.72],
        },
        ...NOSE.slice(1).map(([ahead, down], turn): Surface => {
          const [from, drop] = NOSE[turn] ?? [0, 0];
          const spots = [
            at(point, a, high - drop, -lip - from),
            at(point, b, high - drop, -lip - from),
            at(point, b, high - down, -lip - ahead),
            at(point, a, high - down, -lip - ahead),
          ];
          const wayAt = (share: number): Vector => {
            const angle = share * Math.PI;
            return [back[0] * Math.sin(angle), Math.cos(angle), back[2] * Math.sin(angle)];
          };
          const [one, two] = [wayAt(turn / (NOSE.length - 1)), wayAt((turn + 1) / (NOSE.length - 1))];
          return {
            points: spots,
            facing: [one[0] + two[0], one[1] + two[1], one[2] + two[2]],
            part: tread.part,
            solid: false,
            color: nose ?? tread.color,
            uvs: [
              [from, a],
              [from, b],
              [ahead, b],
              [ahead, a],
            ],
          };
        }),
        {
          points: [at(point, a, low), at(point, b, low), at(point, b, high - 0.056), at(point, a, high - 0.056)],
          facing: back,
          part: riser.part,
          solid: false,
          color: riser.color,
          uvs: [
            [a, 0],
            [b, 0],
            [b, high - low],
            [a, high - low],
          ],
          shades: [0.8, 0.8, 0.62, 0.62],
        },
      ]),
    ];
  });
};

export type Band = {
  readonly at: Frame;
  readonly line: readonly (readonly [side: number, ahead: number])[];
  readonly level: readonly number[];
  readonly back: boolean;
  readonly ends?: readonly [BandEnd, BandEnd];
};

export type BandEnd = "cut" | "return" | readonly [side: number, ahead: number];

export const band = (
  { at, line, level, back, ends = ["cut", "cut"] }: Band,
  profile: readonly (readonly [inset: number, up: number])[],
  look: Look,
  solid = false,
): Surface[] => {
  const zero = pointIn(at, [0, 0, 0]);
  const turn = back ? -1 : 1;
  const spotOf = (index: number): readonly [number, number] => {
    const beyond = index < 0 ? ends[0] : index >= line.length ? ends[1] : undefined;
    return typeof beyond === "object" ? beyond : (line[index] ?? [0, 0]);
  };
  const wayOf = (index: number): readonly [number, number] => {
    const [here, next] = [spotOf(index), spotOf(index + 1)];
    const [dx, dz] = [next[0] - here[0], next[1] - here[1]];
    const length = Math.hypot(dx, dz) || 1;
    return [(-dz / length) * turn, (dx / length) * turn];
  };
  const last = line.length - 2;
  const first = line[0] ?? [0, 0];
  const end = line.at(-1) ?? [0, 0];
  const isRing = line.length > 3 && Math.hypot(first[0] - end[0], first[1] - end[1]) < 0.01;
  const miters = line.map((_, index) => {
    const one = wayOf(index === 0 ? (isRing ? last : typeof ends[0] === "object" ? -1 : 0) : index - 1);
    const two = wayOf(index > last ? (isRing ? 0 : typeof ends[1] === "object" ? last + 1 : last) : index);
    const [x, z] = [one[0] + two[0], one[1] + two[1]];
    const length = Math.hypot(x, z) || 1;
    const cosine = Math.max(0.45, (one[0] * x + one[1] * z) / length);
    return { way: [x / length, z / length] as const, reach: 1 / cosine };
  });
  const lengths = line.reduce<number[]>((sums, [side, ahead], index) => {
    const before = line[index - 1] ?? [side, ahead];
    return [...sums, (sums.at(-1) ?? 0) + Math.hypot(side - before[0], ahead - before[1])];
  }, []);
  const slopes = profile.map((_, index) => {
    const lean = (from: number): readonly [number, number] | undefined => {
      const [here, next] = [profile[from], profile[from + 1]];
      if (!here || !next) return undefined;
      const [dx, dy] = [next[0] - here[0], next[1] - here[1]];
      const length = Math.hypot(dx, dy) || 1;
      return [dy / length, -dx / length];
    };
    return [lean(index - 1) ?? lean(index) ?? [1, 0], lean(index) ?? lean(index - 1) ?? [1, 0]] as const;
  });
  const normalAt = (index: number, isStart: boolean, spot: number): Vector => {
    const [before, after] = slopes[index] ?? [
      [1, 0],
      [1, 0],
    ];
    const isSmooth = before[0] * after[0] + before[1] * after[1] > 0.45;
    const own = isStart ? after : before;
    const [inward, up] = isSmooth ? [before[0] + after[0], before[1] + after[1]] : own;
    const { way } = miters[spot] ?? { way: [1, 0] };
    const tip = pointIn(at, [way[0] * inward, 0, way[1] * inward]);
    const length = Math.hypot(inward, up) || 1;
    return [(tip[0] - zero[0]) / length, up / length, (tip[2] - zero[2]) / length];
  };
  const deepest = profile.reduce((most, [inset]) => (Math.abs(inset) > Math.abs(most) ? inset : most), 0);
  const returns = ([0, 1] as const).map((order) => {
    if (isRing || ends[order] !== "return") return undefined;
    const [from, to] = order === 0 ? [1, 0] : [last, last + 1];
    const [[ax, az], [bx, bz]] = [spotOf(from), spotOf(to)];
    const length = Math.hypot(bx - ax, bz - az);
    if (length < Math.abs(deepest) * 1.2) return undefined;
    return { spot: to, way: [(bx - ax) / length, ((level[to] ?? 0) - (level[from] ?? 0)) / length, (bz - az) / length] as const };
  });
  const shiftAt = (spot: number, inset: number): Vector => {
    const own = returns.find((one) => one?.spot === spot);
    const back = own ? Math.min(0, Math.sign(deepest) * inset - Math.abs(deepest)) : 0;
    return own ? [own.way[0] * back, own.way[1] * back, own.way[2] * back] : [0, 0, 0];
  };
  const spotAt = (spot: number, [inset, up]: readonly [number, number]): Vector => {
    const [side, ahead] = line[spot] ?? [0, 0];
    const { way, reach } = miters[spot] ?? { way: [0, 0], reach: 1 };
    const shift = shiftAt(spot, inset);
    return pointIn(at, [
      side + way[0] * inset * reach + shift[0],
      (level[spot] ?? 0) + up + shift[1],
      ahead + way[1] * inset * reach + shift[2],
    ]);
  };
  let along = 0;
  return profile.slice(1).flatMap((next, index): Surface[] => {
    const here = profile[index] ?? next;
    const [from, to] = [along, along + Math.hypot(next[0] - here[0], next[1] - here[1])];
    along = to;
    const turned = returns.flatMap((own): Surface[] => {
      if (!own) return [];
      const [side, ahead] = line[own.spot] ?? [0, 0];
      const wallAt = ([inset, up]: readonly [number, number]): Vector => {
        const shift = shiftAt(own.spot, inset);
        return pointIn(at, [side + shift[0], (level[own.spot] ?? 0) + up + shift[1], ahead + shift[2]]);
      };
      const out = pointIn(at, [own.way[0], 0, own.way[2]]);
      const [inward, lift] = slopes[index]?.[1] ?? [1, 0];
      const facing: Vector = [(out[0] - zero[0]) * inward, lift, (out[2] - zero[2]) * inward];
      return [
        {
          points: [spotAt(own.spot, here), wallAt(here), wallAt(next), spotAt(own.spot, next)],
          facing,
          part: look.part,
          color: look.color,
          solid,
          uvs: [
            [from, 0],
            [from, here[0]],
            [to, next[0]],
            [to, 0],
          ],
        },
      ];
    });
    const run = line.slice(1).map((_, spot): Surface => {
      const normals = [
        normalAt(index, true, spot),
        normalAt(index, true, spot + 1),
        normalAt(index + 1, false, spot + 1),
        normalAt(index + 1, false, spot),
      ];
      const sum = normals.reduce<Vector>((total, own) => [total[0] + own[0], total[1] + own[1], total[2] + own[2]], [0, 0, 0]);
      const [a, b] = [lengths[spot] ?? 0, lengths[spot + 1] ?? 0];
      return {
        points: [spotAt(spot, here), spotAt(spot + 1, here), spotAt(spot + 1, next), spotAt(spot, next)],
        facing: sum,
        part: look.part,
        color: look.color,
        solid,
        normals,
        uvs: [
          [from, a],
          [from, b],
          [to, b],
          [to, a],
        ],
      };
    });
    return [...run, ...turned];
  });
};
