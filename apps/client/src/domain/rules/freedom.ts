import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import { FREEDOM } from "../constants/freedom.js";
import { PLAYER } from "../constants/player.js";
import type { Body, Intent, Triangle } from "../types/player.js";
import { advance } from "./capsule.js";

type Near = (low: Vector, high: Vector) => readonly Triangle[];

type Box = readonly [low: Vector, high: Vector];

const awayFrom = ([x, y, z]: Vector, [a, b, c]: Vector): number => Math.hypot(x - a, y - b, z - c);

const boxAround = ([x, y, z]: Vector, reach: number): Box => [
  [x - reach, y - reach, z - reach],
  [x + reach, y + PLAYER.height + reach, z + reach],
];

const isIn = ([a, b, c]: Triangle, [low, high]: Box): boolean =>
  ([0, 1, 2] as const).every(
    (axis) =>
      Math.min(a[axis], b[axis], c[axis]) <= high[axis] &&
      Math.max(a[axis], b[axis], c[axis]) >= low[axis],
  );

const leavesBy = (start: Vector, turn: number, solids: readonly Triangle[]): boolean => {
  const { time, tick, reach } = FREEDOM;
  const intent: Intent = { side: 0, ahead: 1, turn, runs: true, jumps: true };
  let body: Body = { position: start, velocity: [0, 0, 0], grounded: true };
  for (let spent = 0; spent < time; spent += tick) {
    const box = boxAround(body.position, PLAYER.reach);
    body = advance(body, intent, solids.filter((own) => isIn(own, box)), tick);
    if (Math.hypot(body.position[0] - start[0], body.position[2] - start[2]) > reach) return true;
  }
  return false;
};

export const isFree = (spot: Vector, near: Near): boolean => {
  const { ways, enough, reach } = FREEDOM;
  const solids = near(...boxAround(spot, reach + PLAYER.reach));
  let open = 0;
  for (let way = 0; way < ways && open < enough; way += 1) {
    if (leavesBy(spot, (way * Math.PI * 2) / ways, solids)) open += 1;
  }
  return open >= enough;
};

export const trailAfter = (trail: readonly Vector[], { position, grounded }: Body): readonly Vector[] =>
  !grounded || trail.some((spot) => awayFrom(spot, position) < FREEDOM.apart)
    ? trail
    : [...trail, position].slice(-FREEDOM.trail);

export const safestFrom = (
  position: Vector,
  trail: readonly Vector[],
  near: Near,
): Vector | undefined =>
  trail
    .map((spot) => ({ spot, away: awayFrom(spot, position) }))
    .filter(({ away }) => away > FREEDOM.nearest && away < FREEDOM.farthest)
    .sort((first, second) => first.away - second.away)
    .find(({ spot }) => isFree(spot, near))?.spot;
