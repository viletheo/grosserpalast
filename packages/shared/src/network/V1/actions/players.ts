import { Action } from "@pendular/common";
import { Empty } from "../schemas/empty.js";
import { Moment } from "../schemas/moment.js";
import { Player, PlayerId, PlayerPlace, PlayerView } from "../schemas/player.js";

export const movePlayer = Action({ input: PlayerView, outputs: [Moment] });

export const placePlayer = Action({ input: PlayerPlace, outputs: [Empty] });

export const showPlayer = Action({ input: Player, outputs: [Empty] });

export const hidePlayer = Action({ input: PlayerId, outputs: [Empty] });
