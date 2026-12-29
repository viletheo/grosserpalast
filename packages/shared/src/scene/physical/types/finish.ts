import type { Material } from "@babylonjs/core/Materials/material.js";
import type { Finish } from "./form.js";

export type Finishes = (finish: Finish) => Material;

export type FinishLook = {
  readonly repeats: boolean;
  readonly pixels: number;
  readonly metres: readonly [u: number, v: number];
  readonly metallic: number;
  readonly relief: number;
  readonly pattern: string;
};
