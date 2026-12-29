import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import { shifted } from "@rabbithxle/shared/scene/physical/rules/place";
import { trailAfter } from "../rules/freedom.js";
import { shiftStance } from "../rules/stance.js";
import type { Stance, StanceHolder } from "../types/player.js";

export const createStance = (): StanceHolder => {
  let stance: Stance | undefined;
  let trail: readonly Vector[] = [];
  return {
    current: () => stance,
    trail: () => trail,
    change(next) {
      stance = next;
      trail = trailAfter(trail, next.body);
    },
    shift(by) {
      if (!stance) return;
      stance = shiftStance(stance, by);
      trail = trail.map((spot) => shifted(by, spot));
    },
  };
};
