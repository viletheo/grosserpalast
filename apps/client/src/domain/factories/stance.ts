import type { Stance, StanceHolder } from "../types/player.js";

export const createStance = (): StanceHolder => {
  let stance: Stance | undefined;
  return {
    current: () => stance,
    change(next) {
      stance = next;
    },
  };
};
