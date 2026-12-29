import type { Vector } from "../../space/types/vector.js";
import type { ThingMaterial, ThingShape } from "./thing.js";

export type Corner = {
  readonly point: Vector;
  readonly normal: Vector;
  readonly uv: readonly [u: number, v: number];
  readonly wear: number;
};

export type Spot = Omit<Corner, "normal">;

export type Face = readonly [Spot, Spot, Spot];

export type Finish =
  | { readonly kind: "surface"; readonly name: ThingMaterial | "woodEnd" | "shade" }
  | Extract<ThingShape, { readonly kind: "stamp" }>;

export type Solid = {
  readonly finish: Finish;
  readonly faces: readonly Face[];
};

export type Form = {
  readonly finish: Finish;
  readonly triangles: readonly (readonly [Corner, Corner, Corner])[];
};
