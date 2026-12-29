import type { Rgb } from "./surface.js";
import type { Vector } from "../../space/types/vector.js";
import type { Air, Blinds, Gathered } from "./air.js";
import type { Opening, RoomSun } from "./daylight.js";
import type { Climate, SceneryName } from "./outdoors.js";

export type SentAtom = readonly [name: string, light: number, ...args: readonly unknown[]];

export type SentSun = Omit<RoomSun, "openings"> & {
  readonly openings: readonly (Omit<Opening, "frame"> & {
    readonly frame: { readonly at: readonly number[] };
  })[];
};

export type SentBlock = {
  readonly key: string;
  readonly atoms: readonly SentAtom[];
  readonly shared: readonly unknown[];
  readonly lamps: readonly (readonly number[])[];
  readonly lights: readonly (readonly number[])[];
  readonly ambient: readonly number[];
  readonly changing: readonly (readonly number[])[];
  readonly sun?: SentSun;
  readonly skin?: SentSkin;
};

export type SentBackdrop = {
  readonly key: string;
  readonly climate: Climate;
  readonly atoms: readonly (readonly [name: string, ...args: readonly unknown[]])[];
  readonly crowds: readonly (readonly [
    name: SceneryName,
    places: readonly number[],
    reached: number,
  ])[];
};

export type SentPane = readonly [
  x: number,
  y: number,
  z: number,
  side: number,
  ahead: number,
  tall: number,
  columns: number,
  rows: number,
  reach: number,
];

export type BakedSun = {
  readonly toward: Vector;
  readonly tint: Rgb;
  readonly isOpen: boolean;
  readonly crowns?: readonly (readonly [x: number, y: number, z: number, radius: number])[] | undefined;
};

export type SentSkin = {
  readonly gathered: Gathered;
  readonly blinds: readonly Blinds[];
  readonly panes: readonly SentPane[];
  readonly warp: number;
  readonly sun?: BakedSun | undefined;
  readonly auras: readonly (readonly number[])[];
};

export type SentMark = readonly [x: number, y: number, z: number, side: number];

export type SentShift = readonly [x: number, y: number, z: number, turn: number];

export type SentSpace = {
  readonly space: number;
  readonly air: Air;
  readonly marks: readonly SentMark[];
  readonly shift: SentShift | null;
  readonly frontier: readonly Vector[];
  readonly closed: readonly (readonly [left: Vector, right: Vector, height: number])[];
};

export type SentSide = {
  readonly blocks: readonly string[];
  readonly backdrop: string | null;
  readonly own?: SentSpace;
};

export type SentPlace = {
  readonly sides: readonly SentSide[];
  readonly marks: readonly SentMark[];
  readonly closed: readonly (readonly [left: Vector, right: Vector, height: number])[];
};

export type SentPreparation = {
  readonly blocks: readonly SentBlock[];
  readonly backdrops: readonly SentBackdrop[];
  readonly keep: readonly string[];
};
