import type { Vector } from "../../space/types/vector.js";
import type { Clump, PlantCrowd, PlantName } from "../types/plant.js";

export const CLUMP = 7;

const cellAt = (value: number): number => Math.floor(value / CLUMP);

export const cellOrder = ([ax, , az]: Vector, [bx, , bz]: Vector): number =>
  cellAt(ax) - cellAt(bx) || cellAt(az) - cellAt(bz);

export const reachOf = (positions: Float32Array): number => {
  let most = 0;
  for (let at = 0; at < positions.length; at += 3)
    most = Math.max(most, Math.hypot(positions[at] ?? 0, positions[at + 1] ?? 0, positions[at + 2] ?? 0));
  return most;
};

const footAt = (matrices: Float32Array, index: number): Vector => [
  matrices[index * 16 + 12] ?? 0,
  matrices[index * 16 + 13] ?? 0,
  matrices[index * 16 + 14] ?? 0,
];

const largestAt = (matrices: Float32Array, index: number): number =>
  Math.hypot(...matrices.subarray(index * 16, index * 16 + 3)) +
  Math.hypot(...matrices.subarray(index * 16 + 4, index * 16 + 7));

const clumpOf = (crowd: PlantCrowd, reach: number, from: number, count: number): Clump => {
  const feet = Array.from({ length: count }, (_, index) => footAt(crowd.matrices, from + index));
  const [x, y, z] = [0, 1, 2].map((axis) => {
    const own = feet.map((foot) => foot[axis] ?? 0);
    return (Math.min(...own) + Math.max(...own)) / 2;
  }) as [number, number, number];
  const radius = feet.reduce(
    (most, [fx, fy, fz], index) =>
      Math.max(most, Math.hypot(fx - x, fy - y, fz - z) + reach * largestAt(crowd.matrices, from + index)),
    0,
  );
  return { crowd, from, count, center: [x, y, z], radius };
};

export const clumpsOf = (crowd: PlantCrowd, reach: number): Clump[] => {
  const total = crowd.matrices.length / 16;
  const starts = Array.from({ length: total }, (_, index) => index).filter(
    (index) => index === 0 || cellOrder(footAt(crowd.matrices, index - 1), footAt(crowd.matrices, index)) !== 0,
  );
  return starts.map((from, index) => clumpOf(crowd, reach, from, (starts[index + 1] ?? total) - from));
};

export type Side = readonly [number, number, number, number];

export const isWithin = (sides: readonly Side[], { center: [x, y, z], radius }: Clump, margin = 0): boolean =>
  sides.every(([a, b, c, d]) => a * x + b * y + c * z + d >= -radius - margin);

export const FAR: Readonly<Record<PlantName, number>> = {
  tree: 30,
  fir: 34,
  cypress: 30,
  palm: 30,
  bush: 20,
  tuft: 15,
  fern: 17,
  flower: 15,
};

export const FAR_SLACK = 3;

export const awayFrom = ([ax, ay, az]: Vector, { center: [x, y, z] }: Clump): number =>
  Math.sqrt((x - ax) ** 2 + (y - ay) ** 2 + (z - az) ** 2);

export const isFarFrom = (eyes: Vector, clump: Clump, wasFar: boolean): boolean =>
  awayFrom(eyes, clump) > FAR[clump.crowd.plant.name] + (wasFar ? -FAR_SLACK : 0);

export const marginAt = ([ax, , az]: Vector, { center: [x, , z] }: Clump): number => 2 + 0.09 * Math.sqrt((x - ax) ** 2 + (z - az) ** 2);

export const packed = (
  clumps: readonly Clump[],
  kind: "matrices" | "tints" | "lights",
  size: number,
): Float32Array => {
  const whole = new Float32Array(clumps.reduce((sum, { count }) => sum + count * size, 0));
  clumps.reduce((at, { crowd, from, count }) => {
    whole.set(crowd[kind].subarray(from * size, (from + count) * size), at);
    return at + count * size;
  }, 0);
  return whole;
};
