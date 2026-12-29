import type { SentGraphic } from "../../scene/physical/types/graphic.js";
import type { Eyes } from "../../scene/space/types/look.js";
import type { BUTTONS } from "../constants/buttons.js";

export type Button = (typeof BUTTONS)[number];

export type Room = {
  readonly ahead: number;
  readonly clear: number;
};

export type SentPush = {
  readonly from: number;
  readonly paces: readonly [least: number, most: number];
  readonly long: number;
};

export type SentOffer = {
  readonly id: number;
  readonly button: Button;
  readonly graphic: readonly SentGraphic[];
  readonly gone: readonly number[];
  readonly room?: Room | undefined;
  readonly push?: SentPush | undefined;
};

export type SentHand = {
  readonly offers: readonly SentOffer[];
  readonly rooms?: readonly (Room & { readonly id: number })[] | undefined;
  readonly gone: readonly number[];
};

export type SentSignal = {
  readonly id: number;
  readonly button: Button;
  readonly isUp?: boolean | undefined;
  readonly at: number;
  readonly offer?: number | undefined;
  readonly eyes?: Eyes | undefined;
};
