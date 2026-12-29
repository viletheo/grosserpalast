import type { Rgb } from "./surface.js";

export type Tones = (u: number, v: number) => Rgb;

export type Pattern = (u: number, v: number) => number;

export type Texture = {
  readonly width: number;
  readonly height: number;
  readonly pixels: () => Uint8Array;
};
