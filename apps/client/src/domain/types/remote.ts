import type { Button, SentHand, SentOffer, SentPush } from "@rabbithxle/shared/remote/types/remote";

export type Hand = {
  readonly deal: (hand: SentHand) => void;
  readonly take: (button: Button) => SentOffer | undefined;
  readonly pushOf: (button: Button) => SentPush | undefined;
  readonly clear: () => void;
};
