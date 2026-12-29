import type { Vector } from "../../space/types/vector.js";
import type { MeshData } from "./mesh.js";
import type { Frame, Lamp, Rgb } from "./surface.js";

export type Opening = {
  readonly frame: Frame;
  readonly size: readonly [wide: number, tall: number];
  readonly panes: readonly [columns: number, rows: number];
};

export type Sun = {
  readonly toward: Vector;
  readonly tint: Rgb;
  readonly power: number;
  readonly leaves: number;
  readonly haze: number;
  readonly openings: readonly Opening[];
};

export type RoomSun = Sun & {
  readonly low: Vector;
  readonly high: Vector;
};

export type Beam = {
  readonly forward: Vector;
  readonly right: Vector;
  readonly up: Vector;
  readonly center: Vector;
  readonly half: number;
};

export type BuiltDaylight = {
  readonly sun: RoomSun;
  readonly ambient: Rgb;
  readonly lamps: readonly Lamp[];
  readonly lit: readonly MeshData[];
  readonly casters: readonly MeshData[];
};

export type Daylight = {
  readonly add: (key: string, own: BuiltDaylight) => void;
  readonly show: (keys: ReadonlySet<string>) => void;
  readonly remove: (key: string) => void;
};
