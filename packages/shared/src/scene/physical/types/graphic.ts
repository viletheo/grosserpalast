import type { Hum, Voice } from "../../sound/types/voice.js";
import type { Bend } from "../../space/types/bend.js";
import type { Motion, Turn, Turning } from "../../space/types/motion.js";
import type { Vector } from "../../space/types/vector.js";
import type { ThingMaterial, ThingShape } from "./thing.js";

export type Graphic = {
  readonly parent: number | null;
  readonly shape: ThingShape | null;
  readonly position: Vector;
  readonly turn: Turn;
  readonly scale: Vector;
  readonly color: string;
  readonly material: ThingMaterial;
  readonly rough: number;
  readonly turns: boolean;
  readonly soft: number;
  readonly motion: Motion;
  readonly bends: readonly Bend[];
  readonly turning: Turning | null;
  readonly voices: readonly Voice[];
  readonly hum: Hum;
};

export type SentGraphic = { readonly id: number } & Partial<Graphic>;

export type SentChange = {
  readonly at: number;
  readonly changed: { readonly graphic?: readonly SentGraphic[] };
  readonly gone: readonly number[];
  readonly settles?: readonly number[] | undefined;
};
