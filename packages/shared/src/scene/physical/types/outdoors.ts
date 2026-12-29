import type { Vector } from "../../space/types/vector.js";
import type { SCENERY } from "../constants/scenery.js";
import type { SKIES } from "../constants/skies.js";
import type { BackdropAtom } from "./atom.js";
import type { Rgb } from "./surface.js";

export type Climate = keyof typeof SKIES;

export type Sun = {
  readonly way: Vector;
  readonly ambient: Rgb;
  readonly direct: Rgb;
};

export type SceneryName = keyof typeof SCENERY;

export type Placement = {
  readonly position: Vector;
  readonly turn: number;
  readonly size: number;
  readonly tint: Rgb;
};

export type Crowd = {
  readonly name: SceneryName;
  readonly placements: readonly Placement[];
};

export type Outdoors = {
  readonly climate: Climate;
  readonly atoms: readonly BackdropAtom[];
  readonly crowds: readonly Crowd[];
};

export type LandGrid = {
  readonly left: number;
  readonly back: number;
  readonly columns: number;
  readonly cell: number;
  readonly heights: readonly number[];
  readonly colors: readonly number[];
  readonly hidden: readonly number[];
  readonly isSolid: boolean;
};

export type ReachedCrowd = Crowd & {
  readonly reached: number;
};

export type Fence = {
  readonly low: number;
  readonly high: number;
  readonly lines: readonly (readonly [x: number, z: number, toX: number, toZ: number])[];
};
