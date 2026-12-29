import type { Vector } from "../../space/types/vector.js";

export type FlatPoint = readonly [first: number, second: number];

export type ThingShape =
  | { readonly kind: "box"; readonly bevel?: number }
  | { readonly kind: "sphere" }
  | {
      readonly kind: "polyhedron";
      readonly points: readonly Vector[];
      readonly faces: readonly (readonly number[])[];
    }
  | { readonly kind: "lathe"; readonly profile: readonly FlatPoint[]; readonly sides?: number }
  | { readonly kind: "plate"; readonly outline: readonly FlatPoint[]; readonly bevel?: number }
  | { readonly kind: "stamp"; readonly text: string; readonly ring: boolean }
  | { readonly kind: "shade" };

export type ThingMaterial = "paint" | "wood" | "metal" | "rubber" | "plastic" | "leather" | "fabric" | "glow";

export type ThingNode = {
  readonly shape: ThingShape | null;
  readonly size: Vector;
  readonly material: ThingMaterial;
  readonly color: string;
  readonly rough: number;
};
