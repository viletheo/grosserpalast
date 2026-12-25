import type { SentPlace, SentPreparation } from "@rabbithxle/shared/scene/physical/types/block";
import type { PlacePlayer } from "./player.js";

export type SceneUpdates = {
  readonly prepare: (preparation: SentPreparation) => void;
  readonly show: (place: SentPlace) => void;
  readonly arrive: PlacePlayer;
};
