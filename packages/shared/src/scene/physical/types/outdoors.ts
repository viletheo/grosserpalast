import type { Vector } from "../../space/types/vector.js";
import type { SCENERY } from "../constants/scenery.js";
import type { BackdropAtom } from "./atom.js";
import type { Rgb } from "./surface.js";

export type Hour = "day" | "night";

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
  readonly hour: Hour;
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
};

export type Tower = {
  readonly center: Vector;
  readonly width: number;
  readonly deep: number;
  readonly lip: number;
  readonly tint: Rgb;
  readonly shifts: readonly number[];
};

export type Pad = {
  readonly center: readonly [x: number, z: number];
  readonly size: readonly [wide: number, deep: number];
  readonly lift: number;
  readonly color: Rgb;
};

export type Edge = {
  readonly from: Vector;
  readonly to: Vector;
  readonly shift: number;
};
