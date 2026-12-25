import type { Vector } from "./vector.js";

export type PathPoint = {
  readonly position: Vector;
  readonly forward: Vector;
};

export type Edges = readonly [left: number, right: number];
