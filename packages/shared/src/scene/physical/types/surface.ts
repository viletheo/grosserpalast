import type { Vector } from "../../space/types/vector.js";
import type { SKINS } from "../constants/skins.js";
import type { TEXTURES } from "../constants/textures.js";
import type { RoomSun } from "./daylight.js";
import type { Climate } from "./outdoors.js";

export type TextureName = keyof typeof TEXTURES;

export type SkinName = keyof typeof SKINS;

export type Part = "plain" | "shade" | "hull" | Climate | TextureName | SkinName;

export type VisiblePart = Exclude<Part, "hull">;

export type Side = "front" | "back" | "left" | "right" | "top" | "bottom";

export type Rgb = readonly [red: number, green: number, blue: number];

export type Uv = readonly [u: number, v: number];

export type Look = {
  readonly part: Part;
  readonly color: Rgb;
  readonly scale: number;
};

export type Paint = Rgb | Look;

export type Surface = {
  readonly points: readonly Vector[];
  readonly facing: Vector;
  readonly part: Part;
  readonly color: Rgb;
  readonly colors?: readonly Rgb[];
  readonly uvs?: readonly Uv[];
  readonly shades?: readonly number[];
  readonly normals?: readonly Vector[];
  readonly alphas?: readonly number[];
  readonly glow?: number;
  readonly sway?: readonly number[];
  readonly solid?: boolean;
  readonly probe?: Vector;
  readonly sunny?: number;
};

export type SpreadPoint = {
  readonly point: Vector;
  readonly color: Rgb;
  readonly shade: number;
  readonly normal: Vector;
};

export type Frame = {
  readonly origin: Vector;
  readonly right: Vector;
  readonly out: Vector;
};

export type Lamp = {
  readonly position: Vector;
  readonly tint: Rgb;
  readonly power: number;
};

export type AmbientPath = {
  readonly samples: readonly { readonly position: Vector; readonly light: Rgb }[];
};

export type Lighting = {
  readonly ambient: Rgb;
  readonly changing?: AmbientPath;
  readonly lamps: readonly Lamp[];
  readonly sun?: RoomSun;
};

export type Baked = {
  readonly points: readonly Vector[];
  readonly facing: Vector;
  readonly part: Part;
  readonly solid?: boolean;
  readonly blends?: boolean;
  readonly uvs?: readonly Uv[];
  readonly tints: readonly (readonly [red: number, green: number, blue: number, alpha: number])[];
  readonly normals?: readonly Vector[];
  readonly lights?: readonly (readonly [red: number, green: number, blue: number, sway: number])[];
  readonly ways?: readonly Vector[];
};

export type Touched = Pick<Baked, "points" | "part" | "solid">;
