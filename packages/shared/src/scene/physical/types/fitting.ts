import type { Look } from "./surface.js";

export type Barrier = {
  readonly height: number;
  readonly base: number;
  readonly depth: number;
  readonly look: Look;
  readonly top: Look;
  readonly isUneven: boolean;
};
