import type { Vector } from "./vector.js";

export type BendWay = "to" | "from" | "there" | "push" | "impact";

export type Bend = {
  readonly at: number;
  readonly long: number;
  readonly way: BendWay;
  readonly axis: Vector;
  readonly along: number;
  readonly across: number;
  readonly pivot: Vector;
  readonly shift: Vector;
  readonly isOwn?: boolean | undefined;
};

export type Bent = {
  readonly rows: readonly [Vector, Vector, Vector];
  readonly offset: Vector;
};
