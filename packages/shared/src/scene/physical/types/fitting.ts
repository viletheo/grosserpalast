import type { Look } from "./surface.js";

export type Fixture = "panel" | "cage" | "bulbs" | "crystals" | "none";

export type Barrier = {
  readonly height: number;
  readonly base: number;
  readonly depth: number;
  readonly look: Look;
  readonly top: Look;
};

export type Joint = {
  readonly width: number;
  readonly height: number;
};
