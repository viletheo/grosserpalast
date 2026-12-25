import type { Obstacles } from "../../domain/ports/obstacles.js";
import { eyesOf, isFallen, step } from "../../domain/rules/stance.js";
import type { StanceHolder } from "../../domain/types/player.js";
import type { MovePlayer } from "../types/player.js";

export const createMovePlayer =
  (obstacles: Obstacles, holder: StanceHolder): MovePlayer =>
  (intent, seconds) => {
    const stance = holder.current();
    if (!stance) return undefined;
    if (obstacles.isEmpty() || isFallen(stance)) return eyesOf(stance);
    const next = step(stance, intent, seconds, obstacles.near);
    holder.change(next);
    return eyesOf(next);
  };
