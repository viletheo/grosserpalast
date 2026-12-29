import type { SentShift } from "@rabbithxle/shared/scene/physical/types/block";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";

export type Triangle = readonly [Vector, Vector, Vector];

export type Shape = {
  readonly radius: number;
  readonly height: number;
};

export type Body = {
  readonly position: Vector;
  readonly velocity: Vector;
  readonly grounded: boolean;
};

export type Stance = {
  readonly body: Body;
  readonly level: number;
};

export type StanceHolder = {
  readonly current: () => Stance | undefined;
  readonly trail: () => readonly Vector[];
  readonly change: (stance: Stance) => void;
  readonly shift: (by: SentShift) => void;
};

export type Intent = {
  readonly side: number;
  readonly ahead: number;
  readonly turn: number;
  readonly runs: boolean;
  readonly jumps: boolean;
};

export type Contact = {
  readonly position: Vector;
  readonly floor: boolean;
  readonly roof: boolean;
};
