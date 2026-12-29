import type { Vector } from "../../space/types/vector.js";
import type { Rgb } from "./surface.js";

export type Hour = "afternoon" | "evening" | "none";

export type Air = {
  readonly hour: Hour;
  readonly haze: Rgb;
  readonly density: number;
  readonly exposure: number;
  readonly sun: Rgb;
  readonly toward: Vector;
  readonly isOpen: boolean;
  readonly dapple: number;
  readonly beam: number;
  readonly aura: number;
  readonly isRich: boolean;
};

export type Gathered = {
  readonly ambient: Rgb;
  readonly sky: Rgb;
  readonly rim: Rgb;
  readonly reach: number;
};

export type Blinds = {
  readonly low: Vector;
  readonly high: Vector;
  readonly walls: readonly number[];
  readonly slabs: readonly (readonly [level: number, rings: readonly (readonly number[])[]])[];
};
