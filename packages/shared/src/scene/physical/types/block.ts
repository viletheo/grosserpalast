import type { Vector } from "../../space/types/vector.js";
import type { Hour, SceneryName } from "./outdoors.js";

export type SentAtom = readonly [name: string, light: number, ...args: readonly unknown[]];

export type SentBlock = {
  readonly key: string;
  readonly atoms: readonly SentAtom[];
  readonly shared: readonly unknown[];
  readonly lamps: readonly (readonly number[])[];
  readonly lights: readonly (readonly number[])[];
  readonly ambient: readonly number[];
  readonly changing: readonly (readonly number[])[];
};

export type SentBackdrop = {
  readonly key: string;
  readonly hour: Hour;
  readonly atoms: readonly (readonly [name: string, ...args: readonly unknown[]])[];
  readonly crowds: readonly (readonly [name: SceneryName, places: readonly number[]])[];
};

export type SentSide = {
  readonly blocks: readonly string[];
  readonly backdrop: string | null;
};

export type SentPlace = {
  readonly sides: readonly SentSide[];
  readonly marks: readonly (readonly [x: number, y: number, z: number, side: number])[];
  readonly closed: readonly (readonly [left: Vector, right: Vector, height: number])[];
};

export type SentPreparation = {
  readonly blocks: readonly SentBlock[];
  readonly backdrops: readonly SentBackdrop[];
  readonly keep: readonly string[];
};
