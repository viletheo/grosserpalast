import type { Player } from "../../domain/types/ghost.js";

export const playerNameView = ({ id, name }: Pick<Player, "id" | "name">): string =>
  name ?? id.slice(0, 8);
