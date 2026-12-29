import type { Vector } from "../../space/types/vector.js";
import type { Barrier } from "./fitting.js";
import type { Look, Paint, Rgb } from "./surface.js";

export type WallShape = {
  readonly count: number;
  readonly first: number;
  readonly last: number;
  readonly at: (index: number, inset: number, height: number) => Vector;
  readonly inwards: (index: number) => Vector;
  readonly along: (index: number) => number;
};

export type Row = {
  readonly inset: (index: number) => number;
  readonly height: (index: number) => number;
};

export type RailStop = {
  readonly foot: Vector;
  readonly out: Vector;
  readonly along: number;
};

export type Rail = {
  readonly stops: readonly RailStop[];
  readonly first: number;
  readonly last: number;
};

export type Pipe = {
  readonly inset: number;
  readonly height: number;
  readonly radius: number;
  readonly paint: Paint;
};

export type Bulk = {
  readonly top: number;
  readonly depths: readonly number[];
};

export type Relief = {
  readonly insets?: readonly (readonly number[])[];
  readonly bulks?: readonly Bulk[];
};

export type WallLook = {
  readonly look: Look;
  readonly height: number;
  readonly trim: Rgb | null;
  readonly isOpen: boolean;
  readonly barrier: Barrier | null;
};

export type WallLine = Relief & {
  readonly line: readonly Vector[];
  readonly start: number;
  readonly first: number;
  readonly last: number;
  readonly outer: readonly (readonly [from: Vector, to: Vector])[] | null;
  readonly skins: readonly boolean[] | null;
};
