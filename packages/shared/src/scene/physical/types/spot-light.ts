import type { Vector } from "../../space/types/vector.js";
import type { Blinds, Gathered } from "./air.js";
import type { BakedSun, SentPane } from "./block.js";
import type { Finishes } from "./finish.js";
import type { Lamp } from "./surface.js";

export type LightSource = {
  readonly lamps: readonly Lamp[];
  readonly gathered: Gathered;
  readonly blinds: readonly Blinds[];
  readonly panes: readonly SentPane[];
  readonly sun?: BakedSun | undefined;
};

export type PaneTable = {
  readonly count: number;
  readonly at: readonly number[];
  readonly side: readonly number[];
};

export type SpotLight = {
  readonly light: readonly number[];
  readonly way: readonly number[];
  readonly share: number;
};

export type FoundLight = {
  readonly panes: PaneTable;
  readonly spot?: SpotLight | undefined;
};

export type ThingLights = {
  readonly isStaged: () => boolean;
  readonly paint: Finishes;
  readonly at: (point: Vector, isFirst: boolean) => FoundLight | undefined;
};

export type ShownLight = {
  light: number[];
  way: number[];
  share: number;
  panes: PaneTable;
};
