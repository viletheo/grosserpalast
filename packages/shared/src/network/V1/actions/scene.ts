import { Action } from "@pendular/common";
import { Empty } from "../schemas/empty.js";
import { Place, Preparation } from "../schemas/scene.js";

export const joinScene = Action({ input: Empty, outputs: [Empty] });

export const prepareScene = Action({ input: Preparation, outputs: [Empty] });

export const showScene = Action({ input: Place, outputs: [Empty] });
