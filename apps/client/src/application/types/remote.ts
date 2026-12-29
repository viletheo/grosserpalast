import type { Button, SentHand, SentOffer } from "@rabbithxle/shared/remote/types/remote";

export type Buttons = {
  readonly down: (button: Button) => void;
  readonly up: (button: Button) => void;
  readonly cancel: () => void;
  readonly force: () => number | undefined;
};

export type DealHand = (hand: SentHand) => void;

export type Stage = {
  readonly moment: () => number;
  readonly hear: (at: number) => void;
  readonly preview: (id: number, offer: SentOffer, at: number) => void;
};
