import type { Vector } from "../../space/types/vector.js";
import { UP } from "../constants/directions.js";
import type { Plant } from "../types/plant.js";
import type { Baked, Look, Rgb } from "../types/surface.js";
import { cross, minus, unit } from "./models.js";
import { randomAt } from "./random.js";

export type Mass = { readonly middle: Vector; readonly size: Vector };

type Corner = {
  readonly point: Vector;
  readonly normal: Vector;
  readonly tint: Rgb;
  readonly shade: number;
  readonly sway: number;
  readonly uv: readonly [number, number];
};

const faceOf = (corners: readonly Corner[], part: Look["part"]): Baked => {
  const sum = corners.reduce<Vector>(
    (total, { normal }) => [total[0] + normal[0], total[1] + normal[1], total[2] + normal[2]],
    [0, 0, 0],
  );
  return {
    points: corners.map(({ point }) => point),
    facing: sum,
    part,
    solid: false,
    uvs: corners.map(({ uv }) => uv),
    normals: corners.map(({ normal }) => normal),
    tints: corners.map(({ tint }) => [...tint, 1] as const),
    lights: corners.map(({ shade, sway }) => [shade, shade, shade, sway] as const),
    ways: corners.map(() => [0, 0.55, 0] as const),
  };
};

const toned = ([r, g, b]: Rgb, amount: number, warm = 0): Rgb => [
  r * amount * (1 + warm * 0.55),
  g * amount * (1 + warm * 0.18),
  b * amount * (1 - warm * 0.35),
];

export const leafFaces = (
  foot: Vector,
  along: Vector,
  across: Vector,
  long: number,
  wide: number,
  normal: Vector,
  tint: Rgb,
  shade: number,
  sway: number,
  part: Look["part"],
): Baked[] => {
  const up = unit(cross(across, along));
  const at = (t: number, side: number, lift: number): Vector => [
    foot[0] + along[0] * long * t + across[0] * wide * side + up[0] * lift * wide,
    foot[1] + along[1] * long * t + across[1] * wide * side + up[1] * lift * wide,
    foot[2] + along[2] * long * t + across[2] * wide * side + up[2] * lift * wide,
  ];
  const corner = (t: number, side: number, lift: number, tone: number): Corner => {
    const lean = side * 0.45;
    return {
      point: at(t, side * 0.5, lift),
      normal: unit([normal[0] + across[0] * lean, normal[1] + across[1] * lean, normal[2] + across[2] * lean]),
      tint: toned(tint, tone, tone > 1 ? 0.12 : 0),
      shade,
      sway: sway * (0.6 + t * 0.6),
      uv: [side * 0.5 * wide, t * long],
    };
  };
  const [stem, tip, spine] = [corner(0, 0, 0, 0.76), corner(1, 0, -0.14, 1.14), corner(0.5, 0, -0.2, 0.9)];
  return ([-1, 1] as const).flatMap((side) => {
    const edge = corner(0.44, side, 0.12, 1.02);
    return [faceOf([stem, edge, spine], part), faceOf([spine, edge, tip], part)];
  });
};

const plainLeaf = (faces: readonly Baked[]): Baked[] => {
  const [first, second, third, fourth] = faces;
  if (!first || !second || !third || !fourth) return [...faces];
  const joined = (from: Baked, to: Baked): Baked => {
    const picked = <T>(own: Baked, list: readonly T[] | undefined, which: number): T[] => {
      const found = list?.[which];
      return found === undefined ? [] : [found];
    };
    const both = <T>(of: (own: Baked) => readonly T[] | undefined): T[] => [
      ...picked(from, of(from), 0),
      ...picked(from, of(from), 1),
      ...picked(to, of(to), 2),
    ];
    return {
      ...from,
      points: both(({ points }) => points),
      uvs: both(({ uvs }) => uvs),
      normals: both(({ normals }) => normals),
      tints: both(({ tints }) => tints),
      lights: both(({ lights }) => lights),
      ways: both(({ ways }) => ways),
    };
  };
  return [joined(first, second), joined(third, fourth)];
};

const roughAt = (way: Vector, seed: number): number =>
  1 +
  0.13 * Math.sin(way[0] * 3.1 + randomAt(seed, 1) * 6) * Math.cos(way[2] * 2.7 + randomAt(seed, 2) * 6) +
  0.09 * Math.sin(way[1] * 4.3 + randomAt(seed, 3) * 6 + way[0] * 2.2);

export const spotOn = ({ middle, size }: Mass, way: Vector, seed: number, reach = 1): Vector => {
  const rough = roughAt(way, seed) * reach;
  return [middle[0] + way[0] * size[0] * rough, middle[1] + way[1] * size[1] * rough, middle[2] + way[2] * size[2] * rough];
};

export const depthIn = (point: Vector, masses: readonly Mass[], own: number): number =>
  masses.reduce((most, { middle, size }, index) => {
    if (index === own) return most;
    const far = Math.hypot(
      (point[0] - middle[0]) / size[0],
      (point[1] - middle[1]) / size[1],
      (point[2] - middle[2]) / size[2],
    );
    return Math.max(most, 1 - far);
  }, 0);

export const shadeAt = (point: Vector, way: Vector, masses: readonly Mass[], own: number, low: number, high: number): number => {
  const height = Math.max(0, Math.min(1, (point[1] - low) / Math.max(0.1, high - low)));
  const under = masses.reduce((sum, { middle, size }, index) => {
    if (index === own) return sum;
    const above = middle[1] - point[1];
    const beside = Math.hypot(point[0] - middle[0], point[2] - middle[2]) / Math.max(size[0], size[2]);
    return sum + (above > 0 && beside < 1.1 ? 0.13 * (1.1 - beside) : 0);
  }, 0);
  return Math.max(0.24, (0.42 + 0.34 * height + 0.34 * Math.max(-0.4, way[1])) * (1 - Math.min(0.55, under)));
};

export const massFaces = (
  masses: readonly Mass[],
  leaf: Look,
  seed: number,
  many: number,
  long: number,
  isFine: boolean,
  isFar = false,
): Baked[] => {
  const low = Math.min(...masses.map(({ middle, size }) => middle[1] - size[1]));
  const high = Math.max(...masses.map(({ middle, size }) => middle[1] + size[1]));
  const [rings, sides] = isFar ? (isFine ? [5, 7] : [4, 6]) : isFine ? [6, 9] : [4, 7];
  return masses.flatMap((mass, order): Baked[] => {
    const own = seed * 19 + order * 7;
    const wayAt = (ring: number, side: number): Vector => {
      const [up, turn] = [(ring / rings) * Math.PI, ((side + (ring % 2) * 0.5) / sides) * Math.PI * 2];
      return [Math.sin(up) * Math.cos(turn), -Math.cos(up), Math.sin(up) * Math.sin(turn)];
    };
    const corner = (ring: number, side: number): Corner => {
      const way = wayAt(ring, side);
      const point = spotOn(mass, way, own, 0.9);
      const shade = shadeAt(point, way, masses, order, low, high);
      return {
        point,
        normal: way,
        tint: toned(leaf.color, 0.62 + 0.12 * randomAt(own + ring * 13, side % sides)),
        shade: shade * 0.8,
        sway: 0.012,
        uv: [(side / sides) * mass.size[0] * 6.28, (ring / rings) * mass.size[1] * 3.14],
      };
    };
    const body = Array.from({ length: rings * sides }, (_, index): Baked[] => {
      const [side, ring] = [index % sides, Math.floor(index / sides)];
      const [a, b, c, d] = [corner(ring, side), corner(ring, side + 1), corner(ring + 1, side + 1), corner(ring + 1, side)];
      const isBuried = [a, b, c, d].every(({ point }) => depthIn(point, masses, order) > 0.18);
      return isBuried ? [] : [faceOf([a, b, c], leaf.part), faceOf([a, c, d], leaf.part)];
    }).flat();
    const share = (mass.size[0] * mass.size[2]) / masses.reduce((sum, { size }) => sum + size[0] * size[2], 0);
    const count = Math.max(6, Math.round(many * share));
    const crust = Array.from({ length: count }, (_, index): Baked[] => {
      const random = (which: number) => randomAt(own + index * 11, which);
      const y = 1 - (2 * (index + 0.5)) / count;
      const turn = index * 2.399963 + random(1) * 0.7;
      const flat = Math.sqrt(Math.max(0, 1 - y * y));
      const way = unit([Math.cos(turn) * flat, y, Math.sin(turn) * flat]);
      const point = spotOn(mass, way, own, 0.84 + 0.1 * random(2));
      if (depthIn(point, masses, order) > 0.1) return [];
      const shade = shadeAt(point, way, masses, order, low, high);
      const size = long * (0.72 + 0.6 * random(3));
      const side = unit(cross(way, Math.abs(way[1]) > 0.9 ? [1, 0, 0] : UP));
      const over = unit(cross(side, way));
      const spin = (random(4) - 0.5) * 2.4 + (random(5) < 0.3 ? 3.1 : 0);
      const lay: Vector = [
        side[0] * Math.cos(spin) + over[0] * Math.sin(spin),
        side[1] * Math.cos(spin) + over[1] * Math.sin(spin) - 0.25,
        side[2] * Math.cos(spin) + over[2] * Math.sin(spin),
      ];
      const lift = 0.42 + 0.45 * random(6);
      const along = unit([lay[0] + way[0] * lift, lay[1] + way[1] * lift, lay[2] + way[2] * lift]);
      const across = unit(cross(along, way));
      const tone = (0.82 + 0.4 * random(7)) * (0.9 + 0.22 * Math.max(0, way[1]));
      const faces = leafFaces(point, along, across, size, size * 0.62, way, toned(leaf.color, tone, random(8) * 0.25), shade, 0.035, leaf.part);
      return isFar ? plainLeaf(faces) : faces;
    }).flat();
    return [...body, ...crust];
  });
};

export const limbFaces = (
  points: readonly Vector[],
  widths: readonly number[],
  look: Look,
  sides: number,
  shade: (height: number) => number,
): Baked[] => {
  const rings = points.map((point, index) => {
    const [before, after] = [points[index - 1] ?? point, points[index + 1] ?? point];
    const far = unit(minus(after, before));
    const across = unit(cross(Math.abs(far[1]) > 0.95 ? [1, 0, 0] : UP, far));
    const up = unit(cross(far, across));
    const wide = (widths[index] ?? 0.1) / 2;
    return Array.from({ length: sides + 1 }, (_, side): Corner => {
      const turn = (side / sides) * Math.PI * 2;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const normal: Vector = [across[0] * c + up[0] * s, across[1] * c + up[1] * s, across[2] * c + up[2] * s];
      const rough = 1 + 0.1 * Math.sin(side * 2.4 + index * 1.7);
      return {
        point: [point[0] + normal[0] * wide * rough, point[1] + normal[1] * wide * rough, point[2] + normal[2] * wide * rough],
        normal,
        tint: look.color,
        shade: shade(point[1]),
        sway: 0,
        uv: [turn * wide, point[1]],
      };
    });
  });
  return rings.slice(1).flatMap((next, index) => {
    const here = rings[index] ?? next;
    return Array.from({ length: sides }, (_, side) =>
      faceOf([here[side], here[side + 1], next[side + 1], next[side]].flatMap((own) => (own ? [own] : [])), look.part),
    );
  });
};

const trunkOf = (
  tall: number,
  thick: number,
  lean: number,
  look: Look,
  seed: number,
  isFine: boolean,
): { faces: Baked[]; at: (t: number) => Vector } => {
  const turn = randomAt(seed, 31) * 6.28;
  const at = (t: number): Vector => {
    const off = lean * tall * t * t + Math.sin(t * 4.2 + turn) * thick * 0.35;
    return [Math.cos(turn) * off, tall * t - 0.12, Math.sin(turn) * off];
  };
  const steps = [0, 0.05, 0.14, 0.32, 0.55, 0.78, 1];
  const widths = [1.75, 1.28, 1.02, 0.88, 0.76, 0.62, 0.4].map((own) => own * thick);
  const shade = (height: number) => 0.62 + 0.3 * Math.min(1, Math.max(0, height) / 0.8) - 0.3 * Math.min(1, Math.max(0, height / tall - 0.4));
  const faces = limbFaces(steps.map(at), widths, look, isFine ? 9 : 6, shade);
  const roots = isFine
    ? Array.from({ length: 6 }, (_, index) => {
        const way = (index / 6) * 6.28 + randomAt(seed, 40 + index) * 0.7;
        const [c, s] = [Math.cos(way), Math.sin(way)];
        const reach = thick * (1.02 + 0.45 * randomAt(seed, 50 + index));
        return limbFaces(
          [
            [c * thick * 0.3, thick * 0.85, s * thick * 0.3],
            [c * thick * 0.62, thick * 0.3, s * thick * 0.62],
            [c * reach, -thick * 0.45, s * reach],
          ],
          [thick * 0.42, thick * 0.52, thick * 0.4],
          look,
          6,
          shade,
        );
      }).flat()
    : [];
  return { faces: [...faces, ...roots], at };
};

const broadTree = ({ variant, fine, leaf, bark }: Plant, isFar: boolean): Baked[] => {
  const seed = variant * 97 + 13;
  const random = (index: number) => randomAt(seed, index);
  const [tall, thick] = [5.4, 0.62];
  const { faces, at } = trunkOf(tall * 0.72, thick, 0.07, bark, seed, fine && !isFar);
  const count = 7 + Math.floor(random(1) * 3);
  const heart = at(0.98);
  const masses: Mass[] = [
    { middle: [heart[0], heart[1] + 1.35, heart[2]], size: [1.85, 1.5, 1.8] },
    ...Array.from({ length: count }, (_, index): Mass => {
      const turn = index * 2.4 + random(index + 10) * 0.8;
      const level = (index / count) * 2 - 0.75;
      const reach = 1.5 * (0.85 + 0.5 * random(index + 20)) * Math.sqrt(Math.max(0.2, 1 - (level * 0.62) ** 2));
      const wide = 1.02 + 0.55 * random(index + 30);
      return {
        middle: [heart[0] + Math.cos(turn) * reach, heart[1] + 1.05 + level * 1.0, heart[2] + Math.sin(turn) * reach],
        size: [wide, wide * (0.74 + 0.16 * random(index + 40)), wide * (0.86 + 0.25 * random(index + 50))],
      };
    }),
  ];
  const limbs = fine
    ? masses.slice(1, 7).flatMap(({ middle }, index) => {
        const from = at(0.62 + 0.06 * index);
        const middleWay: Vector = [
          from[0] * 0.45 + middle[0] * 0.55,
          from[1] * 0.5 + middle[1] * 0.5 - 0.22,
          from[2] * 0.45 + middle[2] * 0.55,
        ];
        return limbFaces([from, middleWay, middle], [thick * 0.42, thick * 0.3, thick * 0.16], bark, isFar ? 3 : 6, () => 0.42);
      })
    : [];
  return [...faces, ...limbs, ...massFaces(masses, leaf, seed, fine ? (isFar ? 260 : 640) : isFar ? 52 : 90, fine ? (isFar ? 0.6 : 0.4) : 0.85, fine, isFar)];
};

const cypressTree = ({ variant, fine, leaf, bark }: Plant, isFar: boolean): Baked[] => {
  const seed = variant * 71 + 5;
  const { faces } = trunkOf(1.4, 0.42, 0.02, bark, seed, fine && !isFar);
  const masses = Array.from({ length: 7 }, (_, index): Mass => {
    const t = index / 6;
    const wide = 1.02 * Math.sin(Math.PI * Math.min(0.97, 0.2 + t * 0.78)) ** 0.8 * (0.92 + 0.16 * randomAt(seed, index));
    return {
      middle: [(randomAt(seed, index + 9) - 0.5) * 0.24, 1.05 + t * 6.5, (randomAt(seed, index + 19) - 0.5) * 0.24],
      size: [wide, 1.15 - t * 0.25, wide],
    };
  });
  return [...faces, ...massFaces(masses, leaf, seed, fine ? (isFar ? 220 : 520) : isFar ? 64 : 110, fine ? (isFar ? 0.5 : 0.34) : 0.62, fine, isFar)];
};

const firTree = ({ variant, fine, leaf, bark }: Plant, isFar: boolean): Baked[] => {
  const seed = variant * 53 + 29;
  const random = (index: number) => randomAt(seed, index);
  const tall = 11;
  const { faces, at } = trunkOf(tall * 0.93, 0.72, 0.02, bark, seed, fine && !isFar);
  const tiers = fine ? 8 : 5;
  const skirts = Array.from({ length: tiers }, (_, tier): Baked[] => {
    const t = tier / (tiers - 1);
    const foot = at(0.38 + t * 0.59);
    const reach = 2.75 * (1 - t) ** 0.82 + 0.42;
    const boughs = Math.max(fine ? 6 : 4, Math.round((fine ? 12 : 6) - t * 5));
    const heart: Mass = { middle: [foot[0], foot[1] - 0.05, foot[2]], size: [reach * 0.52, 0.5 - t * 0.16, reach * 0.52] };
    const body = massFaces([heart], { ...leaf, color: toned(leaf.color, 0.62) }, seed + tier, 4, 0.2, false);
    return [
      ...body,
      ...Array.from({ length: boughs }, (_, index): Baked[] => {
        const own = seed * 7 + tier * 31 + index;
        const turn = ((index + (tier % 2) * 0.5) / boughs) * 6.28 + (randomAt(own, 1) - 0.5) * 0.4;
        const long = reach * (0.82 + 0.32 * randomAt(own, 2));
        const [c, s] = [Math.cos(turn), Math.sin(turn)];
        const droop = 0.24 + 0.2 * (1 - t) + 0.12 * randomAt(own, 3);
        const line = (fine ? [0, 0.3, 0.62, 1] : [0, 0.4, 1]).map((u): Vector => [
          foot[0] + c * long * u,
          foot[1] + 0.12 - long * droop * u * u * 0.9 + (u > 0.9 ? 0.06 : 0),
          foot[2] + s * long * u,
        ]);
        const widths = (fine ? [0.4, 0.86, 0.66, 0.05] : [0.6, 1.25, 0.05]).map((wide) => wide * long * 0.3);
        const across: Vector = [-s, 0, c];
        const rows = line.map((point, row) => {
          const wide = (widths[row] ?? 0) / 2;
          const u = row / (line.length - 1);
          const tone = 0.62 + 0.55 * u;
          const made = (side: number, up: number, normal: Vector, shade: number): Corner => ({
            point: [point[0] + across[0] * wide * side, point[1] + up * wide * 0.42 + 0.03, point[2] + across[2] * wide * side],
            normal: unit(normal),
            tint: toned(leaf.color, tone * (0.88 + 0.24 * randomAt(own, 9 + row)), u * 0.16),
            shade,
            sway: 0.03 * u,
            uv: [side * wide, u * long],
          });
          const top = 0.5 + 0.34 * t + 0.16 * u;
          return [
            made(-1, -0.45, [across[0] * -0.8 + c * 0.3, 0.62, across[2] * -0.8 + s * 0.3], top * 0.9),
            made(0, 0.75, [c * 0.35, 1, s * 0.35], top),
            made(1, -0.45, [across[0] * 0.8 + c * 0.3, 0.62, across[2] * 0.8 + s * 0.3], top * 0.9),
            made(0, -0.5, [0, -1, 0], 0.24),
          ];
        });
        const sheath = rows.slice(1).flatMap((next, row) => {
          const here = rows[row] ?? next;
          return (fine && !isFar ? [0, 1, 2, 3] : [0, 1]).map((side) =>
            faceOf([here[side], here[(side + 1) % 4], next[(side + 1) % 4], next[side]].flatMap((each) => (each ? [each] : [])), leaf.part),
          );
        });
        const fringe = fine
          ? Array.from({ length: 5 }, (_, each) => {
              const u = 0.24 + 0.68 * (each / 4);
              const side = each % 2 === 0 ? 1 : -1;
              const middle: Vector = [foot[0] + c * long * u, foot[1] + 0.12 - long * droop * u * u * 0.9, foot[2] + s * long * u];
              const way = unit([c * 0.75 + across[0] * side, -0.32, s * 0.75 + across[2] * side]);
              const faces = leafFaces(middle, way, unit(cross(way, UP)), long * 0.4 * (1.15 - u * 0.5), 0.24, [c * 0.3, 1, s * 0.3], toned(leaf.color, 1 + 0.2 * randomAt(own, each + 20), 0.1), 0.55 + 0.35 * t, 0.035, leaf.part);
              return isFar ? plainLeaf(faces) : faces;
            }).flat()
          : [];
        return [...sheath, ...fringe];
      }).flat(),
    ];
  }).flat();
  void random;
  return [...faces, ...skirts];
};

const frondFaces = (
  foot: Vector,
  turn: number,
  long: number,
  rise: number,
  fall: number,
  pairs: number,
  wide: number,
  leaf: Look,
  seed: number,
  sway: number,
  isFar: boolean,
): Baked[] => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const at = (u: number): Vector => [
    foot[0] + c * long * (u - 0.12 * u * u),
    foot[1] + long * (rise * u - fall * u * u),
    foot[2] + s * long * (u - 0.12 * u * u),
  ];
  const spine = limbFaces([0, 0.5, 1].map(at), [0.06, 0.036, 0.012].map((own) => own * (0.6 + long * 0.35)), { ...leaf, color: toned(leaf.color, 0.6) }, 3, () => 0.6);
  return [
    ...spine,
    ...Array.from({ length: pairs * 2 }, (_, index): Baked[] => {
      const u = 0.1 + 0.9 * ((Math.floor(index / 2) + 0.5) / pairs);
      const side = index % 2 === 0 ? 1 : -1;
      const [here, next] = [at(u), at(Math.min(1, u + 0.05))];
      const forward = unit(minus(next, here));
      const across: Vector = [-s * side, 0, c * side];
      const way = unit([across[0] + forward[0] * 0.55, forward[1] * 0.55 - 0.16, across[2] + forward[2] * 0.55]);
      const size = wide * Math.sin(Math.PI * Math.min(0.96, 0.16 + u * 0.82)) * (0.9 + 0.2 * randomAt(seed, index));
      const tone = 0.72 + 0.42 * u + 0.16 * randomAt(seed, index + 60);
      const faces = leafFaces(here, way, unit(cross(way, UP)), size, size * 0.34, unit([c * 0.35, 1, s * 0.35]), toned(leaf.color, tone, u * 0.16), 0.42 + 0.5 * u, sway * (0.4 + u), leaf.part);
      return isFar ? plainLeaf(faces) : faces;
    }).flat(),
  ];
};

const fern = ({ variant, fine, leaf }: Plant, isFar: boolean): Baked[] => {
  const seed = variant * 37 + 3;
  const count = fine ? 10 : 6;
  return Array.from({ length: count }, (_, index) => {
    const own = seed * 13 + index;
    const turn = (index / count) * 6.28 + (randomAt(own, 1) - 0.5) * 0.5;
    const inner = index % 3 === 0;
    const long = (inner ? 0.62 : 0.86) * (0.85 + 0.3 * randomAt(own, 2));
    return frondFaces([0, 0.02, 0], turn, long, inner ? 1.25 : 0.95, inner ? 0.72 : 0.86, fine && !isFar ? 7 : 4, fine && !isFar ? 0.3 : 0.4, leaf, own, 0.03, isFar);
  }).flat();
};

const palm = ({ variant, fine, leaf, bark }: Plant, isFar: boolean): Baked[] => {
  const seed = variant * 43 + 17;
  const tall = 5.6;
  const { faces, at } = trunkOf(tall, 0.44, 0.12, bark, seed, fine && !isFar);
  const top = at(1);
  const count = fine ? 13 : 9;
  const heart = massFaces([{ middle: [top[0], top[1] + 0.05, top[2]], size: [0.36, 0.42, 0.36] }], { ...leaf, color: toned(leaf.color, 0.6) }, seed, 14, 0.4, false);
  return [
    ...faces,
    ...heart,
    ...Array.from({ length: count }, (_, index) => {
      const own = seed * 11 + index;
      const inner = index % 3 === 0;
      return frondFaces(top, (index / count) * 6.28 + randomAt(own, 1) * 0.4, 2.7 * (0.88 + 0.24 * randomAt(own, 2)), inner ? 0.85 : 0.5, inner ? 0.95 : 0.92, fine ? 13 : 8, 0.85, leaf, own, 0.05, isFar);
    }).flat(),
  ];
};

const bush = ({ variant, fine, leaf }: Plant, isFar: boolean): Baked[] => {
  const seed = variant * 61 + 7;
  const count = 4 + (variant % 3);
  const masses = Array.from({ length: count }, (_, index): Mass => {
    const turn = index * 2.4 + randomAt(seed, index);
    const reach = index === 0 ? 0 : 0.36 + 0.2 * randomAt(seed, index + 10);
    const wide = (index === 0 ? 0.62 : 0.44) * (0.9 + 0.3 * randomAt(seed, index + 20));
    return { middle: [Math.cos(turn) * reach, wide * 0.72, Math.sin(turn) * reach], size: [wide, wide * 0.92, wide] };
  });
  return massFaces(masses, leaf, seed, fine ? (isFar ? 64 : 150) : isFar ? 22 : 34, fine ? (isFar ? 0.4 : 0.27) : 0.5, fine, isFar);
};

const bladeFaces = (
  foot: Vector,
  turn: number,
  long: number,
  wide: number,
  bend: number,
  leaf: Look,
  tone: number,
  isFine: boolean,
): Baked[] => {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const across: Vector = [-s, 0, c];
  const rows = (isFine ? [0, 0.55, 1] : [0, 1]).map((u) => {
    const out = bend * long * u * u;
    const point: Vector = [foot[0] + c * out, foot[1] + long * u * (1 - 0.32 * bend * u), foot[2] + s * out];
    const half = (wide / 2) * (u < 1 ? 1 - 0.55 * u * u : 0);
    const normal = unit([c * 0.55 * u, 1, s * 0.55 * u]);
    const made = (side: number): Corner => ({
      point: [point[0] + across[0] * half * side, point[1] - Math.abs(side) * half * 0.35, point[2] + across[2] * half * side],
      normal: unit([normal[0] + across[0] * side * 0.35, normal[1], normal[2] + across[2] * side * 0.35]),
      tint: toned(leaf.color, tone * (0.46 + 0.8 * u), u * 0.3),
      shade: 0.3 + 0.68 * u,
      sway: 0.075 * u * u,
      uv: [side * half, u * long],
    });
    return [made(-1), made(0), made(1)];
  });
  return rows.slice(1).flatMap((next, index) => {
    const here = rows[index] ?? next;
    const isTip = index === rows.length - 2;
    return [0, 1].map((side) =>
      faceOf(
        (isTip ? [here[side], here[side + 1], next[1]] : [here[side], here[side + 1], next[side + 1], next[side]]).flatMap((own) => (own ? [own] : [])),
        leaf.part,
      ),
    );
  });
};

const tuft = ({ variant, fine, leaf }: Plant, isFar: boolean): Baked[] => {
  const seed = variant * 29 + 11;
  const count = fine ? 17 : 7;
  const isSparse = fine && isFar;
  return [
    ...Array.from({ length: count }, (_, index) => {
      if (isSparse && index % 2 === 1) return [];
      const own = seed * 17 + index;
      const random = (which: number) => randomAt(own, which);
      const turn = index * 2.4 + random(1) * 0.9;
      const reach = 0.13 * Math.sqrt(index / count);
      const isInner = index < count * 0.4;
      return bladeFaces(
        [Math.cos(turn) * reach, -0.02, Math.sin(turn) * reach],
        turn + (random(2) - 0.5) * 0.7,
        (isInner ? 0.5 : 0.38) * (0.78 + 0.5 * random(3)),
        (isSparse ? 0.085 : fine ? 0.05 : 0.1) * (0.85 + 0.4 * random(4)),
        (isInner ? 0.32 : 0.78) * (0.7 + 0.6 * random(5)),
        leaf,
        0.86 + 0.3 * random(6),
        fine && !isFar,
      );
    }).flat(),
  ];
};

const flower = (plant: Plant, isFar: boolean): Baked[] => {
  const { variant, bark } = plant;
  const seed = variant * 23 + 41;
  const blooms = Array.from({ length: 5 }, (_, index): Baked[] => {
    const random = (which: number) => randomAt(seed * 7 + index, which);
    const turn = index * 2.4 + random(1);
    const reach = 0.05 + 0.13 * random(2);
    const top: Vector = [Math.cos(turn) * reach * 1.6, 0.4 + 0.2 * random(3), Math.sin(turn) * reach * 1.6];
    const stem = limbFaces([[Math.cos(turn) * reach * 0.4, 0, Math.sin(turn) * reach * 0.4], top], [0.016, 0.012], plant.leaf, isFar ? 2 : 3, () => 0.7);
    const petals = Array.from({ length: 5 }, (_, petal) => {
      const way = (petal / 5) * 6.28 + random(4);
      const along = unit([Math.cos(way), 0.42, Math.sin(way)]);
      const faces = leafFaces(top, along, unit(cross(along, UP)), 0.075, 0.062, UP, toned(bark.color, 0.9 + 0.3 * random(5)), 0.95, 0.06, plant.leaf.part);
      return isFar ? plainLeaf(faces) : faces;
    }).flat();
    return [...stem, ...petals];
  }).flat();
  return [...tuft({ ...plant, fine: false }, false), ...blooms];
};

export const plantFaces = (plant: Plant, isFar = false): Baked[] => {
  switch (plant.name) {
    case "tree":
      return broadTree(plant, isFar);
    case "fir":
      return firTree(plant, isFar);
    case "cypress":
      return cypressTree(plant, isFar);
    case "palm":
      return palm(plant, isFar);
    case "bush":
      return bush(plant, isFar);
    case "tuft":
      return tuft(plant, isFar);
    case "fern":
      return fern(plant, isFar);
    case "flower":
      return flower(plant, isFar);
  }
};
