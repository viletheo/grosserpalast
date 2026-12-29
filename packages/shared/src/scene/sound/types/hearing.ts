import type { Vector } from "../../space/types/vector.js";

export type Bounce = readonly [late: number, gain: number];

export type Echo = {
  readonly long: readonly [low: number, high: number];
  readonly gain: number;
  readonly bounces: readonly Bounce[];
};

export type Way = readonly [
  gain: number,
  echoes: number,
  tone: number,
  corner: number,
  beyond: number,
];

export type Heard = {
  readonly echo: Echo;
  readonly corners: readonly Vector[];
  readonly ways: readonly Way[];
  readonly to: readonly number[];
};

export type Spread = {
  readonly low: Vector;
  readonly counts: Vector;
  readonly apart: number;
  readonly runs: readonly number[];
};

export type SentHearing = {
  readonly place: string;
  readonly from: number;
  readonly spread?: Spread | undefined;
  readonly heard?: Heard | undefined;
};
