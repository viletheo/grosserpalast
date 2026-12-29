import { PLAYER } from "../../domain/constants/player.js";
import type { Obstacles } from "../../domain/ports/obstacles.js";
import { isFree, safestFrom } from "../../domain/rules/freedom.js";
import { standAt } from "../../domain/rules/stance.js";
import type { StanceHolder } from "../../domain/types/player.js";
import type { FreePlayer } from "../types/player.js";

export const createFreePlayer =
  (obstacles: Obstacles, holder: StanceHolder, startAgain: () => void): FreePlayer =>
  () => {
    const position = holder.current()?.body.position;
    if (!position || obstacles.isEmpty()) return;
    const safe = safestFrom(position, holder.trail(), obstacles.near);
    if (safe) holder.change(standAt([safe[0], safe[1] + PLAYER.eyes + 0.02, safe[2]]));
    else if (!isFree(position, obstacles.near)) startAgain();
  };
