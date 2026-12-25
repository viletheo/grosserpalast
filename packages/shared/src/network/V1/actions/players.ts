import { Action } from "@pendular/common";
import { Empty } from "../schemas/empty.js";
import { Player, PlayerId, PlayerPlace, PlayerView } from "../schemas/player.js";

export const movePlayer = Action({ input: PlayerView, outputs: [Empty] });

export const placePlayer = Action({ input: PlayerPlace, outputs: [Empty] });

export const showPlayer = Action({ input: Player, outputs: [Empty] });

export const hidePlayer = Action({ input: PlayerId, outputs: [Empty] });
