import type { Vector } from "./vector.js";

export type Turn = readonly [x: number, y: number, z: number, w: number];

export type MotionKey = {
  readonly at: number;
  readonly position: Vector;
  readonly arrives: Vector;
  readonly leaves: Vector;
  readonly turn: Turn;
};

export type Motion = readonly MotionKey[];

export type AngleKey = {
  readonly at: number;
  readonly angle: number;
  readonly arrives: number;
  readonly leaves: number;
};

export type Turning = {
  readonly axis: "x" | "y" | "z";
  readonly keys: readonly AngleKey[];
};

export type Joint = Turning & { readonly node: number };
