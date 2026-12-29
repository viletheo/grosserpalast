import type { Vector } from "../../space/types/vector.js";
import { UP } from "../constants/directions.js";
import type { Frame, Look, Rgb, Surface } from "../types/surface.js";
import { minus, placerIn, unit } from "./models.js";
import { pointIn } from "./solids.js";

export type SunPatch = {
  readonly at: Frame;
  readonly place: readonly [u: number, v: number];
  readonly inner: readonly (readonly [side: number, ahead: number])[];
  readonly outer: readonly (readonly [side: number, ahead: number])[];
};

export const sunpatch = ({ at, place, inner, outer }: SunPatch, look: Look): Surface[] => {
  const made = (spots: readonly (readonly [side: number, ahead: number])[], alphas: readonly number[]): Surface => ({
    points: spots.map(([side, ahead]) => pointIn(at, [-side, 0.005, ahead])),
    facing: UP,
    part: look.part,
    color: look.color,
    solid: false,
    uvs: spots.map(([side, ahead]) => [place[0] + side, place[1] + ahead] as const),
    alphas,
    sunny: 2,
  });
  return [
    ...(inner.length > 2 ? [made(inner, inner.map(() => 1))] : []),
    ...inner.flatMap((own, index): Surface[] => {
      const next = (index + 1) % inner.length;
      const [b, c, d] = [inner[next], outer[next], outer[index]];
      return b && c && d ? [made([own, b, c, d], [1, 1, 0, 0])] : [];
    }),
  ];
};

export type Beam = {
  readonly at: Frame;
  readonly from: readonly Vector[];
  readonly to: readonly Vector[];
  readonly round?: boolean;
  readonly fades?: boolean;
};

export const beam = ({ at, from, to, round = false, fades = false }: Beam, tint: Rgb, power: number): Surface[] => {
  const mean = (ring: readonly Vector[]): Vector =>
    ring.reduce<Vector>((sum, own) => [sum[0] + own[0] / ring.length, sum[1] + own[1] / ring.length, sum[2] + own[2] / ring.length], [0, 0, 0]);
  const placer = placerIn(at);
  const parts = round ? 1 : 3;
  const split = (ring: readonly Vector[]): Vector[] =>
    ring.flatMap((own, index) => {
      const next = ring[(index + 1) % ring.length] ?? own;
      return Array.from({ length: parts }, (_, part): Vector => {
        const t = part / parts;
        return [own[0] + (next[0] - own[0]) * t, own[1] + (next[1] - own[1]) * t, own[2] + (next[2] - own[2]) * t];
      });
    });
  const [first, last] = [split(from), split(to)];
  const [near, far] = [mean(from), mean(to)];
  const axis = unit(minus(far, near));
  const lengths = first.reduce<number[]>((sums, own, index) => {
    const before = first[index - 1] ?? own;
    return [...sums, (sums.at(-1) ?? 0) + Math.hypot(...minus(own, before))];
  }, []);
  const whole = (lengths.at(-1) ?? 0) + Math.hypot(...minus(first[0] ?? near, first.at(-1) ?? near));
  const outAt = (index: number): Vector => {
    const own = minus(last[index % last.length] ?? far, far);
    const along = own[0] * axis[0] + own[1] * axis[1] + own[2] * axis[2];
    return placer.way(unit([own[0] - axis[0] * along, own[1] - axis[1] * along, own[2] - axis[2] * along]));
  };
  const spotAt = (index: number, share: number): Vector => {
    const [a, b] = [first[index % first.length] ?? near, last[index % last.length] ?? far];
    return placer.point([a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share, a[2] + (b[2] - a[2]) * share]);
  };
  const steps = fades ? [0, 0.22, 0.5, 0.75, 1] : [0, 0.12, 0.45, 1];
  const own = (share: number) => Math.min(1, share / 0.5) ** 1.5;
  return first.flatMap((_, index) =>
    steps.slice(1).map((end, step): Surface => {
      const start = steps[step] ?? 0;
      const [u, v] = [lengths[index] ?? 0, index + 1 === first.length ? whole : (lengths[index + 1] ?? whole)];
      const [one, two] = [outAt(index), outAt(index + 1)];
      return {
        points: [spotAt(index, start), spotAt(index + 1, start), spotAt(index + 1, end), spotAt(index, end)],
        facing: one,
        part: "beam",
        color: tint,
        solid: false,
        glow: 1,
        normals: [one, two, two, one],
        uvs: [
          [u, start],
          [v, start],
          [v, end],
          [u, end],
        ],
        alphas: fades ? [power * own(start), power * own(start), power * own(end), power * own(end)] : [power, power, power, power],
      };
    }),
  );
};
