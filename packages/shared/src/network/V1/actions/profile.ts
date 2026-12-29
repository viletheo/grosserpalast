import { Action } from "@pendular/common";
import { Empty } from "../schemas/empty.js";
import { PlayerName } from "../schemas/player.js";

export const renamePlayer = Action({ input: PlayerName, outputs: [Empty] });
