import { eyesOf } from "../../domain/rules/stance.js";
import type { StanceHolder } from "../../domain/types/player.js";
import type { ShiftPlayer } from "../types/player.js";

export const createShiftPlayer =
  (holder: StanceHolder): ShiftPlayer =>
  (shift) => {
    holder.shift(shift);
    const stance = holder.current();
    return stance && eyesOf(stance);
  };
