import { standAt } from "../../domain/rules/stance.js";
import type { StanceHolder } from "../../domain/types/player.js";
import type { PlacePlayer } from "../types/player.js";

export const createPlacePlayer =
  (holder: StanceHolder): PlacePlayer =>
  (position) =>
    holder.change(standAt(position));
