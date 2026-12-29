import { Action } from "@pendular/common";
import { Empty } from "../schemas/empty.js";
import { Hand, Signal } from "../schemas/remote.js";

export const pressButton = Action({ input: Signal, outputs: [Empty] });

export const dealHand = Action({ input: Hand, outputs: [Empty] });
