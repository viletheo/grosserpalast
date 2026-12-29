import type { Vector } from "./vector.js";

export type Look = {
  readonly turn: number;
  readonly tilt: number;
};

export type Eyes = Look & { readonly position: Vector };
