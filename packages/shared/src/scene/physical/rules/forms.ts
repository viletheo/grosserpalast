import { add, cross, dot, scaled, unit } from "../../space/rules/vector.js";
import type { Vector } from "../../space/types/vector.js";
import { FORMS } from "../constants/forms.js";
import type { Corner, Face, Finish, Form, Solid, Spot } from "../types/form.js";
import type { FlatPoint, ThingMaterial, ThingNode } from "../types/thing.js";
import { randomAt } from "./random.js";

type Axis = 0 | 1 | 2;

const AXES = [0, 1, 2] as const;

export const vectorOf = (read: (axis: Axis) => number): Vector => [read(0), read(1), read(2)];

export const normalOfFace = ([one, two, three]: Face): Vector =>
  unit(cross(add(three.point, one.point, -1), add(two.point, one.point, -1)));

export const isSame = (one: Vector, other: Vector): boolean =>
  Math.hypot(...add(one, other, -1)) < 1e-9;

export const fan = (corners: readonly Spot[], out: Vector): Face[] => {
  const spots = corners.filter(({ point }, index) => {
    const before = corners[(index + corners.length - 1) % corners.length];
    return !before || !isSame(point, before.point);
  });
  return spots.slice(2).flatMap((third, index) => {
    const [first, second] = [spots[0], spots[index + 1]];
    if (!first || !second) return [];
    const face: Face = [first, second, third];
    const way = cross(add(second.point, first.point, -1), add(third.point, first.point, -1));
    if (Math.hypot(...way) < 1e-12) return [];
    return [dot(way, out) > 0 ? [first, third, second] : face];
  });
};

export const alongOf = (size: Vector): Axis =>
  AXES.reduce<Axis>((best, axis) => (size[axis] > size[best] + 1e-6 ? axis : best), 0);

export const surfaceOf = (name: Extract<Finish, { kind: "surface" }>["name"]): Finish => ({
  kind: "surface",
  name,
});

export const boxSolids = (size: Vector, bevel: number, material: ThingMaterial): Solid[] => {
  const along = alongOf(size);
  const [first, second] = AXES.filter((axis) => axis !== along) as [Axis, Axis];
  const half = scaled(size, 0.5);
  const edge = Math.min(bevel, ...half.map((own) => own * 0.9));
  const ringOf = (inset: number): FlatPoint[] => {
    const [wide, tall] = [half[first] - inset, half[second] - inset];
    const cut = Math.min(edge, wide * 0.9, tall * 0.9);
    return [
      [wide, -(tall - cut)],
      [wide, tall - cut],
      [wide - cut, tall],
      [-(wide - cut), tall],
      [-wide, tall - cut],
      [-wide, -(tall - cut)],
      [-(wide - cut), -tall],
      [wide - cut, -tall],
    ];
  };
  const parts = Math.min(FORMS.stations, Math.max(1, Math.round(size[along] / FORMS.stretch)));
  const reach = half[along] - edge;
  const stations = Array.from({ length: parts + 1 }, (_, index) => ({
    place: -reach + (reach * 2 * index) / parts,
    ring: ringOf(0),
  }));
  const spotOf = (place: number, [a, b]: FlatPoint, uv: readonly [number, number], wear = 1): Spot => ({
    point: vectorOf((axis) => (axis === along ? place : axis === first ? a : b)),
    uv,
    wear,
  });
  const outOf = (one: FlatPoint, two: FlatPoint): Vector =>
    vectorOf((axis) =>
      axis === along ? 0 : axis === first ? (one[0] + two[0]) / half[first] : (one[1] + two[1]) / half[second],
    );
  const rounds = ringOf(0).reduce<number[]>((sums, [a, b], index, ring) => {
    const [x, y] = ring[(index + 1) % ring.length] ?? [a, b];
    return [...sums, (sums.at(-1) ?? 0) + Math.hypot(x - a, y - b)];
  }, [0]);
  const sides = stations.slice(1).flatMap((to, index) => {
    const from = stations[index] ?? to;
    return from.ring.flatMap((one, side) => {
      const next = (side + 1) % from.ring.length;
      const [two, three, four] = [from.ring[next], to.ring[next], to.ring[side]];
      if (!two || !three || !four) return [];
      const wear = side % 2 === 1 ? FORMS.wear : 1;
      const [begins, ends] = [rounds[side] ?? 0, rounds[side + 1] ?? 0];
      return fan(
        [
          spotOf(from.place, one, [from.place, begins], wear),
          spotOf(from.place, two, [from.place, ends], wear),
          spotOf(to.place, three, [to.place, ends], wear),
          spotOf(to.place, four, [to.place, begins], wear),
        ],
        outOf(one, two),
      );
    });
  });
  const ends = [-1, 1].flatMap((end) => {
    const [outer, inner] = [ringOf(0), ringOf(edge)];
    const way = vectorOf((axis) => (axis === along ? end : 0));
    const rim = outer.flatMap((one, side) => {
      const next = (side + 1) % outer.length;
      const [two, three, four] = [outer[next], inner[next], inner[side]];
      if (!two || !three || !four) return [];
      return fan(
        [
          spotOf(end * reach, one, one, FORMS.wear),
          spotOf(end * reach, two, two, FORMS.wear),
          spotOf(end * half[along], three, three, FORMS.wear),
          spotOf(end * half[along], four, four, FORMS.wear),
        ],
        way,
      );
    });
    return [...rim, ...fan(inner.map((own) => spotOf(end * half[along], own, own)), way)];
  });
  return material === "wood"
    ? [
        { finish: surfaceOf("wood"), faces: sides },
        { finish: surfaceOf("woodEnd"), faces: ends },
      ]
    : [{ finish: surfaceOf(material), faces: [...sides, ...ends] }];
};

export const latheFaces = (
  profile: readonly FlatPoint[],
  size: Vector,
  sides: number = FORMS.sides,
): Face[] => {
  let long = 0;
  return profile.slice(1).flatMap((to, index) => {
    const from = profile[index] ?? to;
    const [begins, ends] = [long, long + Math.hypot(to[0] - from[0], to[1] - from[1])];
    long = ends;
    const [out, up] = [-(to[1] - from[1]), to[0] - from[0]];
    const isCap = Math.abs(out) > Math.abs(up);
    const round = (Math.PI * 2 * Math.max(from[1], to[1]) * size[1]) / sides;
    const at = (side: number, [x, radius]: FlatPoint, along: number): Spot => {
      const angle = ((side % sides) / sides) * Math.PI * 2;
      const [y, z] = [Math.cos(angle) * radius * size[1], Math.sin(angle) * radius * size[2]];
      return { point: [x * size[0], y, z], uv: isCap ? [y, z] : [along, side * round], wear: 1 };
    };
    return Array.from({ length: sides }, (_, side) => {
      const middle = ((side + 0.5) / sides) * Math.PI * 2;
      return fan(
        [at(side, from, begins), at(side + 1, from, begins), at(side + 1, to, ends), at(side, to, ends)],
        [out, Math.cos(middle) * up, Math.sin(middle) * up],
      );
    }).flat();
  });
};

export const plateFaces = (
  outline: readonly FlatPoint[],
  size: Vector,
  bevel: number,
): Face[] => {
  const points = outline.map(([y, z]): FlatPoint => [y * size[1], z * size[2]]);
  const middle = points.reduce<FlatPoint>(
    ([y, z], own) => [y + own[0] / points.length, z + own[1] / points.length],
    [0, 0],
  );
  const half = size[0] / 2;
  const edge = Math.min(bevel, half * 0.9);
  const inset = points.map(([y, z]): FlatPoint => {
    const far = Math.hypot(y - middle[0], z - middle[1]) || 1;
    const share = Math.max(0.2, 1 - (edge * 1.3) / far);
    return [middle[0] + (y - middle[0]) * share, middle[1] + (z - middle[1]) * share];
  });
  const spotOf = (x: number, [y, z]: FlatPoint, wear = 1): Spot => ({
    point: [x, y, z],
    uv: [y, z + x],
    wear,
  });
  const caps = [-1, 1].flatMap((side) =>
    fan(inset.map((own) => spotOf(side * half, own)), [side, 0, 0]),
  );
  const rims = points.flatMap((from, index) => {
    const next = (index + 1) % points.length;
    const [to, near, far] = [points[next], inset[index], inset[next]];
    if (!to || !near || !far) return [];
    const out: Vector = [0, (from[0] + to[0]) / 2 - middle[0], (from[1] + to[1]) / 2 - middle[1]];
    return [
      ...fan([spotOf(edge - half, from), spotOf(half - edge, from), spotOf(half - edge, to), spotOf(edge - half, to)], out),
      ...[-1, 1].flatMap((side) =>
        fan(
          [
            spotOf(side * (half - edge), from, FORMS.wear),
            spotOf(side * (half - edge), to, FORMS.wear),
            spotOf(side * half, far, FORMS.wear),
            spotOf(side * half, near, FORMS.wear),
          ],
          add([side, 0, 0], unit(out)),
        ),
      ),
    ];
  });
  return [...caps, ...rims];
};

export const polyhedronFaces = (
  points: readonly Vector[],
  faces: readonly (readonly number[])[],
  size: Vector,
): Face[] => {
  const placed = points.map((point) => vectorOf((axis) => point[axis] * size[axis]));
  return faces.flatMap((face) => {
    const own = face.map((index) => placed[index]).filter((point) => point !== undefined);
    const [one, two, three] = own;
    if (!one || !two || !three) return [];
    const out = unit(cross(add(two, one, -1), add(three, one, -1)));
    return fan(own.map((point) => ({ point, uv: [point[0] + point[1], point[2]], wear: 1 })), out);
  });
};

export const sheetFaces = (
  size: Vector,
  out: Vector,
  place: (u: number, v: number) => Vector,
): Face[] => {
  const uvs = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ] as const;
  return fan(
    uvs.map((uv) => {
      const at = place(uv[0] - 0.5, uv[1] - 0.5);
      return { point: vectorOf((axis) => at[axis] * size[axis]), uv, wear: 1 };
    }),
    out,
  );
};

export const solidsOf = ({ shape, size, material }: ThingNode): Solid[] => {
  if (!shape) return [];
  const finish = surfaceOf(material);
  switch (shape.kind) {
    case "box":
      return boxSolids(size, shape.bevel ?? 0, material);
    case "sphere": {
      const profile = Array.from({ length: FORMS.rings + 1 }, (_, index): FlatPoint => {
        const angle = (index / FORMS.rings) * Math.PI;
        const isPole = index === 0 || index === FORMS.rings;
        return [-Math.cos(angle) / 2, isPole ? 0 : Math.sin(angle) / 2];
      });
      return [{ finish, faces: latheFaces(profile, size) }];
    }
    case "polyhedron":
      return [{ finish, faces: polyhedronFaces(shape.points, shape.faces, size) }];
    case "lathe":
      return [{ finish, faces: latheFaces(shape.profile, size, shape.sides) }];
    case "plate":
      return [{ finish, faces: plateFaces(shape.outline, size, shape.bevel ?? 0) }];
    case "stamp":
      return [{ finish: shape, faces: sheetFaces(size, [0, 0, 1], (u, v) => [-u, v, 0]) }];
    case "shade":
      return [
        { finish: surfaceOf("shade"), faces: sheetFaces(size, [0, 1, 0], (u, v) => [u, 0, v]) },
      ];
  }
};

export const wobbleAt = (point: Vector, seed: number): Vector => {
  const place = scaled(point, 1 / FORMS.wave);
  const cell = place.map(Math.floor) as unknown as Vector;
  const inside = vectorOf((axis) => {
    const share = place[axis] - cell[axis];
    return share * share * (3 - 2 * share);
  });
  const wave = [0, 1, 2, 3, 4, 5, 6, 7].reduce<Vector>((sum, corner) => {
    const step = vectorOf((axis) => (corner >> axis) & 1);
    const weight = AXES.reduce<number>(
      (own, axis) => own * (step[axis] === 1 ? inside[axis] : 1 - inside[axis]),
      1,
    );
    const key = (cell[0] + step[0]) * 73 + (cell[1] + step[1]) * 179 + (cell[2] + step[2]) * 283;
    return add(sum, vectorOf((axis) => randomAt(seed + axis * 101, key + 4096) * 2 - 1), weight);
  }, [0, 0, 0]);
  const [x, y, z] = point.map((own) => Math.round(own * 5000)) as unknown as Vector;
  const key = Math.imul(x, 7919) + Math.imul(y, 104729) + Math.imul(z, 1299709);
  const chip = vectorOf((axis) => randomAt(seed + 7 + axis * 57, key) * 2 - 1);
  return add(wave, chip, FORMS.chip);
};

const spotKey = (point: Vector): string => point.map((own) => Math.round(own * 1e5)).join(",");

export const smoothed = (faces: readonly Face[]): ((face: Face, point: Vector) => Vector) => {
  const around = new Map<string, Vector[]>();
  faces.forEach((face) => {
    const normal = normalOfFace(face);
    face.forEach(({ point }) => {
      const key = spotKey(point);
      around.set(key, [...(around.get(key) ?? []), normal]);
    });
  });
  return (face, point) => {
    const own = normalOfFace(face);
    const near = (around.get(spotKey(point)) ?? []).filter((other) => dot(own, other) > FORMS.crease);
    return near.length > 0 ? unit(near.reduce((sum, other) => add(sum, other))) : own;
  };
};

const isRound = ({ shape }: ThingNode): boolean => shape?.kind === "lathe" || shape?.kind === "sphere";

export const formsOf = (node: ThingNode, seed = 0): Form[] =>
  solidsOf(node).map(({ finish, faces }) => {
    const moved = faces.map(
      (face) =>
        face.map((spot) =>
          node.rough > 0
            ? { ...spot, point: add(spot.point, wobbleAt(spot.point, seed), node.rough) }
            : spot,
        ) as unknown as Face,
    );
    const normalAt = isRound(node) ? smoothed(moved) : normalOfFace;
    return {
      finish,
      triangles: moved.map((face) => {
        const [one, two, three] = face;
        return [
          { ...one, normal: normalAt(face, one.point) },
          { ...two, normal: normalAt(face, two.point) },
          { ...three, normal: normalAt(face, three.point) },
        ] as const satisfies readonly [Corner, Corner, Corner];
      }),
    };
  });
