import type { Vector } from "../../space/types/vector.js";
import { UP } from "../constants/directions.js";
import type { Model, Shape } from "../types/model.js";
import type { Frame, Look, Rgb, Surface, Uv } from "../types/surface.js";
import { randomAt } from "./random.js";
import { pointIn } from "./solids.js";

type Placer = {
  readonly point: (own: Vector) => Vector;
  readonly way: (own: Vector) => Vector;
};

export const unit = ([x, y, z]: Vector): Vector => {
  const length = Math.sqrt(x * x + y * y + z * z) || 1;
  return [x / length, y / length, z / length];
};

export const cross = (first: Vector, second: Vector): Vector => [
  first[1] * second[2] - first[2] * second[1],
  first[2] * second[0] - first[0] * second[2],
  first[0] * second[1] - first[1] * second[0],
];

export const minus = (first: Vector, second: Vector): Vector => [
  first[0] - second[0],
  first[1] - second[1],
  first[2] - second[2],
];

export const placerIn = (at: Frame): Placer => ({
  point: (own) => pointIn(at, own),
  way: ([side, up, out]) => [
    at.right[0] * side + at.out[0] * out,
    up,
    at.right[2] * side + at.out[2] * out,
  ],
});

type Made = Omit<Surface, "part" | "color">;

export const FACET = 0.34;

export const FULL = 0.2;

export const faceted = ({ normals, points, ...own }: Made): Made => {
  if (!normals) return { ...own, points };
  const [a = UP, b = UP, c = UP] = points;
  const flat = unit(cross(minus(b, a), minus(c, a)));
  const side = flat[0] * own.facing[0] + flat[1] * own.facing[1] + flat[2] * own.facing[2] < 0 ? -FACET : FACET;
  return {
    ...own,
    points,
    normals: normals.map((normal) =>
      unit([
        normal[0] * (1 - FACET) + flat[0] * side,
        normal[1] * (1 - FACET) + flat[1] * side,
        normal[2] * (1 - FACET) + flat[2] * side,
      ]),
    ),
  };
};

const dressed = (made: readonly Made[], look: Look, tint: Rgb, glow?: number, isSoft = false): Surface[] =>
  (isSoft ? made : made.map(faceted)).map((own) => ({
    ...own,
    part: look.part,
    color: [look.color[0] * tint[0], look.color[1] * tint[1], look.color[2] * tint[2]],
    ...(glow === undefined ? {} : { glow }),
  }));

export const boxFaces = (
  foot: Vector,
  [wide, tall, deep]: Vector,
  turn: number,
  edge: number,
  lean: number,
  { point, way }: Placer,
): Made[] => {
  const [cosine, sine] = [Math.cos(turn), Math.sin(turn)];
  const [cl, sl] = [Math.cos(lean), Math.sin(lean)];
  const turned = ([x, y, z]: Vector): Vector => {
    const [ly, lz] = [y * cl - z * sl, y * sl + z * cl];
    return [x * cosine + lz * sine, ly, -x * sine + lz * cosine];
  };
  const half: Vector = [wide / 2, tall / 2, deep / 2];
  const sizes: Vector = [wide, tall, deep];
  const thin = Math.min(...sizes);
  const bevel = Math.min(edge, thin * 0.4);
  const longest = sizes.indexOf(Math.max(...sizes)) as 0 | 1 | 2;
  const loose = Math.min(0.01, 0.002 + sizes[longest] * 0.003, thin * 0.07);
  const seed = Math.round(foot[0] * 131 + foot[1] * 57 + foot[2] * 211 + wide * 97 + tall * 13);
  const at = (own: Vector): Vector => {
    const octant = (own[0] > 0 ? 1 : 0) + (own[1] > 0 ? 2 : 0) + (own[2] > 0 ? 4 : 0);
    const off = (axis: number) => (randomAt(seed, octant * 3 + axis) - 0.5) * 2 * loose;
    const [x, y, z] = turned([own[0] + off(0), own[1] + half[1] + off(1) * 0.6, own[2] + off(2)]);
    return point([foot[0] + x, foot[1] + y, foot[2] + z]);
  };
  const wayIn = (own: Vector): Vector => way(turned(unit(own)));
  const uvOf = (axis: number, own: Vector): Uv => {
    const [a, b] = [0, 1, 2].filter((other) => other !== axis) as [number, number];
    const [across, along] = b === longest || (a !== longest && b === 1) ? [a, b] : [b, a];
    return [(own[across] ?? 0) + foot[0] * 0.7, (own[along] ?? 0) + foot[2] * 0.7];
  };
  const made = (axis: number, spots: readonly Vector[], ways: readonly Vector[]): Made => {
    const sum = ways.reduce<Vector>((total, own) => [total[0] + own[0], total[1] + own[1], total[2] + own[2]], [0, 0, 0]);
    return {
      points: spots.map(at),
      facing: wayIn(sum),
      normals: ways.map(wayIn),
      uvs: spots.map((own) => uvOf(axis, own)),
    };
  };
  const signs = [-1, 1] as const;
  const isSoft = bevel >= 0.01;
  const reach = bevel * 0.27;
  const triple = (value: (axis: 0 | 1 | 2) => number): Vector => [value(0), value(1), value(2)];
  const onFace = (axis: number, sign: Vector): Vector =>
    triple((own) => sign[own] * (half[own] - (own === axis ? 0 : bevel)));
  const onEdge = (along: number, sign: Vector): Vector =>
    triple((own) => sign[own] * (half[own] - (own === along ? bevel : reach)));
  const faceWay = (axis: number, sign: Vector): Vector =>
    triple((own) => (own === axis ? sign[own] : sign[own] * (bevel > 0.004 ? FULL : 0)));
  const edgeWay = (along: number, sign: Vector): Vector => triple((own) => (own === along ? 0 : sign[own]));
  const signsOf = (pairs: readonly (readonly [number, number])[]): Vector =>
    triple((own) => pairs.find(([axis]) => axis === own)?.[1] ?? 1);
  const faces: Made[] = [];
  for (const axis of [0, 1, 2] as const) {
    const [a, b] = [(axis + 1) % 3, (axis + 2) % 3];
    for (const sign of signs) {
      const corners = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([sa, sb]) =>
        signsOf([[axis, sign], [a, sa], [b, sb]]),
      );
      faces.push(made(axis, corners.map((own) => onFace(axis, own)), corners.map((own) => faceWay(axis, own))));
    }
    if (bevel < 0.0015) continue;
    for (const sa of signs) {
      for (const sb of signs) {
        const [low, high] = [signsOf([[axis, -1], [a, sa], [b, sb]]), signsOf([[axis, 1], [a, sa], [b, sb]])];
        if (!isSoft) {
          faces.push(
            made(b, [onFace(a, low), onFace(a, high), onFace(b, high), onFace(b, low)], [faceWay(a, low), faceWay(a, high), faceWay(b, high), faceWay(b, low)]),
          );
          continue;
        }
        faces.push(
          made(b, [onFace(a, low), onFace(a, high), onEdge(axis, high), onEdge(axis, low)], [faceWay(a, low), faceWay(a, high), edgeWay(axis, high), edgeWay(axis, low)]),
          made(a, [onEdge(axis, low), onEdge(axis, high), onFace(b, high), onFace(b, low)], [edgeWay(axis, low), edgeWay(axis, high), faceWay(b, high), faceWay(b, low)]),
        );
      }
    }
  }
  if (bevel < 0.0015) return faces;
  for (const x of signs) {
    for (const y of signs) {
      for (const z of signs) {
        const own: Vector = [x, y, z];
        const tips = [0, 1, 2].map((axis) => ({ spot: onFace(axis, own), way: faceWay(axis, own) }));
        const middles = [0, 1, 2].map((axis) => ({ spot: onEdge(axis, own), way: edgeWay(axis, own) }));
        const add = (...spots: ({ spot: Vector; way: Vector } | undefined)[]) => {
          const known = spots.flatMap((each) => (each ? [each] : []));
          faces.push(made(1, known.map(({ spot }) => spot), known.map(({ way: each }) => each)));
        };
        if (!isSoft) {
          add(tips[0], tips[1], tips[2]);
          continue;
        }
        add(tips[0], middles[2], middles[1]);
        add(tips[1], middles[0], middles[2]);
        add(tips[2], middles[1], middles[0]);
        add(middles[0], middles[1], middles[2]);
      }
    }
  }
  return faces;
};

export const latheFaces = (
  [x, y, z]: Vector,
  profile: readonly (readonly [number, number])[],
  sides: number,
  { point, way }: Placer,
): Made[] => {
  const turns = Array.from({ length: sides + 1 }, (_, index) => (index / sides) * Math.PI * 2);
  const slopes = profile.map((_, index) => {
    const lean = (from: number): readonly [number, number] => {
      const [here, next] = [profile[from], profile[from + 1]];
      if (!here || !next) return [0, 0];
      const [dr, dy] = [next[0] - here[0], next[1] - here[1]];
      const length = Math.hypot(dr, dy) || 1;
      return [dy / length, -dr / length];
    };
    return [lean(index - 1), lean(index)] as const;
  });
  const normalAt = (index: number, isStart: boolean, turn: number): Vector => {
    const [before, after] = slopes[index] ?? [
      [1, 0],
      [1, 0],
    ];
    const own = isStart ? after : before;
    const isSmooth = before[0] * after[0] + before[1] * after[1] > 0.8;
    const [r, up] = isSmooth ? [before[0] + after[0], before[1] + after[1]] : own;
    return unit(way([Math.cos(turn) * r, up, Math.sin(turn) * r]));
  };
  let along = 0;
  return profile.slice(1).flatMap(([r1, y1], index): Made[] => {
    const [r0, y0] = profile[index] ?? [0, 0];
    const [from, to] = [along, along + Math.hypot(r1 - r0, y1 - y0)];
    along = to;
    if (to - from < 1e-5) return [];
    return turns.slice(1).map((next, side): Made => {
      const turn = turns[side] ?? 0;
      const spot = (r: number, height: number, angle: number) =>
        point([x + Math.cos(angle) * r, y + height, z + Math.sin(angle) * r]);
      const wide = Math.max(r0, r1);
      const all = [
        { p: spot(r0, y0, turn), n: normalAt(index, true, turn), u: [turn * wide, from] as const },
        { p: spot(r0, y0, next), n: normalAt(index, true, next), u: [next * wide, from] as const },
        { p: spot(r1, y1, next), n: normalAt(index + 1, false, next), u: [next * wide, to] as const },
        { p: spot(r1, y1, turn), n: normalAt(index + 1, false, turn), u: [turn * wide, to] as const },
      ];
      const kept = r0 < 1e-4 ? [all[0], all[2], all[3]] : r1 < 1e-4 ? [all[0], all[1], all[2]] : all;
      const used = kept.flatMap((own) => (own ? [own] : []));
      const sum = used.reduce<Vector>((total, { n }) => [total[0] + n[0], total[1] + n[1], total[2] + n[2]], [0, 0, 0]);
      return {
        points: used.map(({ p }) => p),
        facing: unit(sum),
        normals: used.map(({ n }) => n),
        uvs: used.map(({ u }) => u),
      };
    });
  });
};

export const rodFaces = (
  points: readonly Vector[],
  [wide, tall]: readonly [number, number],
  sides: number,
  tip: number,
  { point, way }: Placer,
): Made[] => {
  const ways = points.map((own, index) => {
    const before = unit(minus(own, points[index - 1] ?? own));
    const after = unit(minus(points[index + 1] ?? own, own));
    const sum: Vector = [before[0] + after[0], before[1] + after[1], before[2] + after[2]];
    const far = unit(sum);
    const cosine = Math.max(0.35, before[0] * far[0] + before[1] * far[1] + before[2] * far[2]);
    return { far, wider: index === 0 || index === points.length - 1 ? 1 : 1 / cosine };
  });
  let last: Vector = [0, 1, 0];
  const isBox = sides === 4;
  const count = isBox ? 8 : sides;
  const rings = points.map((own, index) => {
    const { far, wider } = ways[index] ?? { far: UP, wider: 1 };
    const seed: Vector = Math.abs(far[1]) > 0.97 ? (index === 0 ? [1, 0, 0] : last) : [0, 1, 0];
    const across = unit(cross(seed, far));
    const up = unit(cross(far, across));
    last = up;
    const thin = 1 - (1 - tip) * (points.length > 1 ? index / (points.length - 1) : 0);
    const flat = Math.hypot(far[0], far[2]) > 0.2;
    return Array.from({ length: count + 1 }, (_, side) => {
      const angle = ((side + 0.5) / count) * Math.PI * 2;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const cut = Math.min(0.026, Math.min(wide, tall) * 0.32);
      const squared = (own: number, size: number) =>
        isBox ? Math.sign(own) * (Math.abs(own) > 0.7 ? size / 2 : size / 2 - cut) : (own * size) / 2;
      const [a, b] = [squared(c, wide) * thin, squared(s, tall) * thin];
      const stretch = flat ? wider : 1;
      const spot: Vector = [
        own[0] + across[0] * a * stretch + up[0] * b,
        own[1] + across[1] * a + up[1] * b * (flat ? wider : 1),
        own[2] + across[2] * a * stretch + up[2] * b,
      ];
      const normal = unit([across[0] * c + up[0] * s, across[1] * c + up[1] * s, across[2] * c + up[2] * s]);
      return { spot, normal };
    });
  });
  const around = isBox ? (wide + tall) / 4 : (Math.PI * (wide + tall)) / 2 / sides;
  let along = 0;
  const walls = rings.slice(1).flatMap((next, index): Made[] => {
    const here = rings[index] ?? next;
    const length = Math.hypot(...minus(points[index + 1] ?? UP, points[index] ?? UP));
    const [from, to] = [along, along + length];
    along = to;
    return Array.from({ length: count }, (_, side): Made => {
      const corners = [here[side], here[side + 1], next[side + 1], next[side]].flatMap((own) => (own ? [own] : []));
      const sum = corners.reduce<Vector>(
        (total, { normal }) => [total[0] + normal[0], total[1] + normal[1], total[2] + normal[2]],
        [0, 0, 0],
      );
      const facing = unit(way(sum));
      return {
        points: corners.map(({ spot }) => point(spot)),
        facing,
        normals: corners.map(({ normal }) => way(normal)),
        uvs: [
          [side * around, from],
          [(side + 1) * around, from],
          [(side + 1) * around, to],
          [side * around, to],
        ],
      };
    });
  });
  const cap = (index: number, sign: number): Made => {
    const ring = (rings.at(index) ?? []).slice(0, count);
    const { far } = ways.at(index) ?? { far: UP };
    return {
      points: ring.map(({ spot }) => point(spot)),
      facing: way([far[0] * sign, far[1] * sign, far[2] * sign]),
      uvs: ring.map((_, side) => [side * around, 0] as const),
    };
  };
  return [...walls, cap(0, -1), ...(tip > 0.1 ? [cap(-1, 1)] : [])];
};

export const sheetFaces = (
  corners: readonly [Vector, Vector, Vector, Vector],
  [columns, rows]: readonly [number, number],
  wave: number,
  folds: number,
  { point, way }: Placer,
): Made[] => {
  const [a, b, c, d] = corners;
  const out = unit(cross(minus(b, a), minus(d, a)));
  const [wide, tall] = [Math.hypot(...minus(b, a)), Math.hypot(...minus(d, a))];
  const at = (u: number, v: number): Vector => {
    const swell = Math.sin(u * folds * Math.PI * 2 + Math.sin(v * 2.2) * 0.35) * wave * (0.75 + 0.25 * v);
    const mix = (axis: 0 | 1 | 2) =>
      (a[axis] * (1 - u) + b[axis] * u) * (1 - v) + (d[axis] * (1 - u) + c[axis] * u) * v + out[axis] * swell;
    return [mix(0), mix(1), mix(2)];
  };
  const normalAt = (u: number, v: number): Vector => {
    const reach = 0.004;
    return unit(cross(minus(at(u + reach, v), at(u - reach, v)), minus(at(u, v + reach), at(u, v - reach))));
  };
  return Array.from({ length: columns * rows }, (_, index): Made[] => {
    const [column, row] = [index % columns, Math.floor(index / columns)];
    const spots = [
      [column / columns, row / rows],
      [(column + 1) / columns, row / rows],
      [(column + 1) / columns, (row + 1) / rows],
      [column / columns, (row + 1) / rows],
    ] as const;
    const normals = spots.map(([u, v]) => way(normalAt(u, v)));
    const points = spots.map(([u, v]) => point(at(u, v)));
    const [facing = UP] = normals;
    const uvs = spots.map(([u, v]) => [u * wide, v * tall] as const);
    const flip = (own: Vector): Vector => [-own[0], -own[1], -own[2]];
    return [
      { points, facing, normals, uvs },
      { points, facing: flip(facing), normals: normals.map(flip), uvs, solid: false },
    ];
  }).flat();
};

export const ballFaces = (
  middle: Vector,
  radii: Vector,
  rough: number,
  seed: number,
  { point, way }: Placer,
): Made[] => {
  const [rings, sides] = rough > 0 ? [7, 10] : [8, 12];
  const phases = [0, 1, 2, 3, 4, 5].map((index) => randomAt(seed, index) * 6.28);
  const swell = ([x, y, z]: Vector) =>
    1 +
    rough *
      (0.5 * Math.sin(x * 2.3 + (phases[0] ?? 0)) * Math.cos(z * 2.1 + (phases[1] ?? 0)) +
        0.32 * Math.sin(y * 3.7 + (phases[2] ?? 0) + x * 1.7) +
        0.2 * Math.sin(z * 5.3 + (phases[3] ?? 0)) * Math.cos(x * 5.9 + (phases[4] ?? 0)));
  const wayAt = (ring: number, side: number): Vector => {
    const up = (ring / rings) * Math.PI;
    const turn = (side / sides) * Math.PI * 2;
    return [Math.sin(up) * Math.cos(turn), -Math.cos(up), Math.sin(up) * Math.sin(turn)];
  };
  const spotOf = (own: Vector): Vector => {
    const size = swell(own);
    return [
      middle[0] + own[0] * radii[0] * size,
      middle[1] + own[1] * radii[1] * size,
      middle[2] + own[2] * radii[2] * size,
    ];
  };
  const normalOf = (own: Vector): Vector => {
    const [side, ahead] = Math.abs(own[1]) > 0.9 ? [[1, 0, 0] as Vector, [0, 0, 1] as Vector] : [unit([-own[2], 0, own[0]]), unit(cross(own, [-own[2], 0, own[0]]))];
    const reach = 0.05;
    const near = (axis: Vector, sign: number) =>
      spotOf(unit([own[0] + axis[0] * reach * sign, own[1] + axis[1] * reach * sign, own[2] + axis[2] * reach * sign]));
    const normal = unit(cross(minus(near(side, 1), near(side, -1)), minus(near(ahead, 1), near(ahead, -1))));
    return normal[0] * own[0] + normal[1] * own[1] + normal[2] * own[2] < 0
      ? [-normal[0], -normal[1], -normal[2]]
      : normal;
  };
  const width = Math.max(radii[0], radii[2]);
  return Array.from({ length: rings * sides }, (_, index): Made => {
    const [side, ring] = [index % sides, Math.floor(index / sides)];
    const spots = ([[ring, side], [ring, side + 1], [ring + 1, side + 1], [ring + 1, side]] as const).filter(
      ([own], corner) => !(own === 0 && corner === 1) && !(own === rings && corner === 2),
    );
    const ways = spots.map(([r, s]) => wayAt(r, s));
    const normals = ways.map((own) => way(normalOf(own)));
    return {
      points: ways.map((own) => point(spotOf(own))),
      facing: way(wayAt(ring + 0.5, side + 0.5)),
      normals,
      uvs: spots.map(([r, s]) => [(s / sides) * width * 5, (r / rings) * radii[1] * 3] as const),
    };
  });
};

export const shadeFaces = (
  [x, y, z]: Vector,
  [wide, deep]: readonly [number, number],
  strength: number,
  turn: number,
  { point }: Placer,
): Surface[] => {
  const spread = Math.min(0.35, Math.min(wide, deep) * 0.6 + 0.06);
  const [cosine, sine] = [Math.cos(turn), Math.sin(turn)];
  const ring = (extra: number): Vector[] =>
    (
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const
    ).map(([a, b]) => {
      const [px, pz] = [a * (wide / 2 + extra), b * (deep / 2 + extra)];
      return point([x + px * cosine + pz * sine, y + 0.007, z - px * sine + pz * cosine]);
    });
  const [inner, outer] = [ring(-Math.min(wide, deep) * 0.18), ring(spread)];
  const made = (points: readonly Vector[], alphas: readonly number[]): Surface => ({
    points,
    facing: UP,
    part: "gloom",
    color: [0, 0, 0],
    alphas,
    solid: false,
  });
  return [
    made(inner, inner.map(() => strength)),
    ...inner.flatMap((own, index): Surface[] => {
      const next = (index + 1) % 4;
      const [b, c, d] = [inner[next], outer[next], outer[index]];
      return b && c && d ? [made([own, b, c, d], [strength, strength, 0, 0])] : [];
    }),
  ];
};

export const shapeFaces = (shape: Shape, model: Model, tint: Rgb, placer: Placer): Surface[] => {
  if (shape[0] === "shade") return shadeFaces(shape[1], shape[2], shape[3], shape[4] ?? 0, placer);
  const look = model.looks[shape[1]];
  if (!look) return [];
  const glow = model.glow?.[shape[1]];
  const made = (() => {
    switch (shape[0]) {
      case "box":
        return boxFaces(shape[2], shape[3], shape[4] ?? 0, shape[5] ?? Math.min(0.018, Math.min(...shape[3]) * 0.3), shape[6] ?? 0, placer);
      case "lathe":
        return latheFaces(shape[2], shape[3], shape[4] ?? 12, placer);
      case "rod":
        return rodFaces(shape[2], shape[3], shape[4] ?? 4, shape[5] ?? 1, placer);
      case "sheet":
        return sheetFaces(shape[2], shape[3], shape[4], shape[5], placer);
      case "ball":
        return ballFaces(shape[2], shape[3], shape[4] ?? 0, shape[5] ?? 0, placer);
      case "halo": {
        const [[x, y, z], [wide, tall]] = [shape[2], shape[3]];
        const uvs: Uv[] = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ];
        return [
          {
            points: uvs.map(([a, b]) => placer.point([x + (a * wide) / 2, y + (b * tall) / 2, z])),
            facing: placer.way([0, 0, 1]),
            uvs,
          },
        ];
      }
      case "face": {
        const [a = UP, b = UP, c = UP] = shape[2];
        const normal = unit(cross(minus(b, a), minus(c, a)));
        const across = unit(minus(b, a));
        const up = cross(normal, across);
        return [
          {
            points: shape[2].map(placer.point),
            facing: placer.way(normal),
            uvs: shape[2].map((own): Uv => {
              const [x, y, z] = minus(own, a);
              return [x * across[0] + y * across[1] + z * across[2], x * up[0] + y * up[1] + z * up[2]];
            }),
          },
        ];
      }
    }
  })();
  const probe = middleOf(made);
  return dressed(made, look, tint, glow || undefined, shape[0] === "sheet").map((own) => ({ ...own, probe }));
};

export const middleOf = (made: readonly { readonly points: readonly Vector[] }[]): Vector => {
  const [low, high]: [[number, number, number], [number, number, number]] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  made.forEach(({ points }) =>
    points.forEach((point) =>
      ([0, 1, 2] as const).forEach((axis) => {
        low[axis] = Math.min(low[axis], point[axis]);
        high[axis] = Math.max(high[axis], point[axis]);
      }),
    ),
  );
  return [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2];
};

export const model = (at: Frame, own: Model, tint: Rgb = [1, 1, 1], solid = true): Surface[] => {
  const placer = placerIn(at);
  return own.shapes
    .flatMap((shape) => shapeFaces(shape, own, tint, placer))
    .map((surface) => {
      const { probe } = surface;
      const depth = probe ? (probe[0] - at.origin[0]) * at.out[0] + (probe[2] - at.origin[2]) * at.out[2] : 0;
      const lift = own.front === undefined ? 0 : Math.max(0, own.front - depth);
      return {
        ...surface,
        solid: solid && surface.solid !== false,
        ...(probe && lift > 0
          ? { probe: [probe[0] + at.out[0] * lift, probe[1], probe[2] + at.out[2] * lift] as const }
          : {}),
      };
    });
};
