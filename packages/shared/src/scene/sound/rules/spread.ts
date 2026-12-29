import type { Vector } from "../../space/types/vector.js";
import type { Spread } from "../types/hearing.js";

export type Cells = Omit<Spread, "runs">;

export const cellAt = ({ low, counts, apart }: Cells, place: Vector): number => {
  const [wide, tall, deep] = counts;
  const x = Math.floor((place[0] - low[0]) / apart);
  const y = Math.floor((place[1] - low[1]) / apart);
  const z = Math.floor((place[2] - low[2]) / apart);
  if (x < 0 || y < 0 || z < 0 || x >= wide || y >= tall || z >= deep) return -1;
  return (z * tall + y) * wide + x;
};

export const runsOf = (areas: ArrayLike<number>): readonly number[] => {
  const runs: number[] = [];
  for (let cell = 0; cell < areas.length; cell += 1) {
    const area = areas[cell] ?? -1;
    if (cell > 0 && areas[cell - 1] === area) runs[runs.length - 1] = (runs.at(-1) ?? 0) + 1;
    else runs.push(area, 1);
  }
  return runs;
};

export const areasIn = ({ counts, runs }: Spread): Int16Array => {
  const areas = new Int16Array(counts[0] * counts[1] * counts[2]).fill(-1);
  let cell = 0;
  for (let run = 0; run < runs.length; run += 2) {
    const next = cell + (runs[run + 1] ?? 0);
    areas.fill(runs[run] ?? -1, cell, next);
    cell = next;
  }
  return areas;
};
