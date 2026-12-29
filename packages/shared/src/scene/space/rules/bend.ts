import type { Bend, Bent } from "../types/bend.js";
import type { Vector } from "../types/vector.js";
import { bounceInOut, bounceThereAndBack, impact, pushOff } from "./ease.js";

const LEAST = 1e-3;

export const weightOf = ({ at, long, way }: Bend, moment: number): number => {
  const share = (moment - at) / long;
  if (way === "there") return bounceThereAndBack(share);
  if (way === "push") return pushOff(share);
  if (way === "impact") return impact(share);
  return way === "to" ? bounceInOut(share) : 1 - bounceInOut(share);
};

export const isOver = ({ at, long, way }: Bend, moment: number): boolean =>
  way !== "to" && way !== "push" && moment >= at + long;

const rowsOf = ([x, y, z]: Vector, along: number, across: number): Bent["rows"] => {
  const more = along - across;
  return [
    [across + more * x * x, more * x * y, more * x * z],
    [more * y * x, across + more * y * y, more * y * z],
    [more * z * x, more * z * y, across + more * z * z],
  ];
};

const through = (rows: Bent["rows"], [x, y, z]: Vector): Vector => {
  const [a, b, c] = rows;
  return [
    a[0] * x + b[0] * y + c[0] * z,
    a[1] * x + b[1] * y + c[1] * z,
    a[2] * x + b[2] * y + c[2] * z,
  ];
};

const STRETCH = { most: 0.18, calm: 16, fastest: 25, least: 0.004 } as const;

export const stretchedBy = ([x, y, z]: Vector, soft: number): Bent | undefined => {
  const pace = Math.hypot(x, y, z);
  if (pace > STRETCH.fastest) return undefined;
  const more = soft * STRETCH.most * (1 - Math.exp((-pace * pace) / STRETCH.calm));
  if (more < STRETCH.least) return undefined;
  const rows = rowsOf([x / pace, y / pace, z / pace], 1 + more, 1 / Math.sqrt(1 + more));
  return { rows, offset: [0, 0, 0] };
};

const UNBENT: Bent = {
  rows: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  offset: [0, 0, 0],
};

const mixed = (one: Vector, other: Vector, share: number): Vector => [
  one[0] + (other[0] - one[0]) * share,
  one[1] + (other[1] - one[1]) * share,
  one[2] + (other[2] - one[2]) * share,
];

export const between = (
  one: Bent | undefined,
  other: Bent | undefined,
  share: number,
): Bent | undefined => {
  if (!one && !other) return undefined;
  const [from, to] = [one ?? UNBENT, other ?? UNBENT];
  const row = (index: 0 | 1 | 2) => mixed(from.rows[index], to.rows[index], share);
  return { rows: [row(0), row(1), row(2)], offset: mixed(from.offset, to.offset, share) };
};

export const bentBy = (
  bends: readonly Bend[],
  moment: number,
  before?: Bent,
): Bent | undefined => {
  let bent = before;
  bends.forEach((bend) => {
    const weight = weightOf(bend, moment);
    if (Math.abs(weight) < LEAST) return;
    const { axis, pivot, shift } = bend;
    const along = Math.max(LEAST, 1 + (bend.along - 1) * weight);
    const across = Math.max(LEAST, 1 + (bend.across - 1) * weight);
    const rows = rowsOf(axis, along, across);
    const [x, y, z] = through(rows, pivot);
    const reach = Math.hypot(...pivot);
    const left = reach === 0 ? 0 : 1 - Math.hypot(x, y, z) / reach;
    const [a, b, c] = bent?.rows ?? [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    const [u, v, w] = bent?.offset ?? [0, 0, 0];
    bent = {
      rows: [through(rows, a), through(rows, b), through(rows, c)],
      offset: [
        u + pivot[0] * left + shift[0] * weight,
        v + pivot[1] * left + shift[1] * weight,
        w + pivot[2] * left + shift[2] * weight,
      ],
    };
  });
  return bent;
};
