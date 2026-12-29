import type { Vector } from "../../space/types/vector.js";
import type { Look } from "./surface.js";

export type Shape =
  | readonly ["box", look: number, foot: Vector, size: Vector, turn?: number, edge?: number, lean?: number]
  | readonly ["lathe", look: number, foot: Vector, profile: readonly (readonly [radius: number, height: number])[], sides?: number]
  | readonly ["rod", look: number, points: readonly Vector[], section: readonly [wide: number, tall: number], sides?: number, tip?: number]
  | readonly ["sheet", look: number, corners: readonly [Vector, Vector, Vector, Vector], cells: readonly [number, number], wave: number, folds: number]
  | readonly ["ball", look: number, middle: Vector, radii: Vector, rough?: number, seed?: number]
  | readonly ["face", look: number, corners: readonly Vector[]]
  | readonly ["halo", look: number, middle: Vector, size: readonly [wide: number, tall: number]]
  | readonly ["shade", foot: Vector, size: readonly [wide: number, deep: number], strength: number, turn?: number];

export type Model = {
  readonly looks: readonly Look[];
  readonly shapes: readonly Shape[];
  readonly glow?: readonly number[];
  readonly front?: number;
};
