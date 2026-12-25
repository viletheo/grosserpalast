import type { PathPoint } from "../../space/types/path.js";
import type { Hour } from "./outdoors.js";
import type { Vector } from "../../space/types/vector.js";
import type { Frame, Look, Rgb } from "./surface.js";
import type { Hedge, WallLook } from "./wall.js";

export type Stop = {
  readonly point: PathPoint;
  readonly left: number;
  readonly right: number;
  readonly along: number;
  readonly drops?: readonly number[];
  readonly insets?: readonly (readonly number[])[];
  readonly hedges?: readonly Hedge[];
};

export type Hall = {
  readonly stops: readonly Stop[];
  readonly first: number;
  readonly last: number;
};

export type HallLook = {
  readonly floor: Look;
  readonly trail: Rgb | null;
  readonly stripe: Rgb | null;
  readonly ceiling: Look;
  readonly panels: number;
  readonly wall: WallLook;
  readonly isStepped: boolean;
};

export type Cover = readonly (readonly (readonly number[])[])[];

export type Bank = {
  readonly crest: number;
  readonly insets: readonly number[];
};

export type Station = {
  readonly point: PathPoint;
  readonly half: number;
  readonly height: number;
  readonly along: number;
  readonly banks: readonly [left: Bank, right: Bank];
  readonly drops: readonly number[];
  readonly isRough: boolean;
};

export type RunLayer = {
  readonly look: Look;
  readonly trail?: Rgb | undefined;
};

export type RunLook = {
  readonly floor: readonly RunLayer[];
  readonly wall: readonly RunLayer[];
  readonly ceiling: readonly RunLayer[];
  readonly tread: Look;
  readonly sky: Hour;
  readonly base: number;
  readonly crest: Look;
  readonly tall: number;
  readonly isCrowned: boolean;
  readonly nosing: Rgb;
  readonly riser: Rgb;
};

export type Run = {
  readonly stations: readonly Station[];
  readonly first: number;
  readonly last: number;
  readonly height: number;
  readonly isOpen: boolean;
  readonly floor: Cover;
  readonly walls: readonly [left: Cover, right: Cover];
  readonly caps: readonly [left: Cover, right: Cover];
  readonly backs: readonly [left: Cover, right: Cover];
  readonly ceiling: Cover;
};

export type Gap = Pick<Station, "point" | "half" | "height">;

export type QuiltPoint = {
  readonly point: Vector;
  readonly normal: Vector;
  readonly across: number;
  readonly along: number;
  readonly shade: number;
  readonly side: number;
};

export type Shore = {
  readonly frame: Frame;
  readonly width: number;
  readonly glow: number;
};
