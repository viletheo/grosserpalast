import type { Frame } from "./surface.js";

export type Patch = {
  readonly at: Frame;
  readonly shift: readonly [u: number, v: number];
  readonly whole: number;
  readonly pieces: readonly (readonly (readonly [side: number, ahead: number])[])[];
  readonly shades: readonly number[];
  readonly trails?: readonly number[];
  readonly heights?: readonly number[];
  readonly slopes?: readonly (readonly [side: number, ahead: number])[];
};
