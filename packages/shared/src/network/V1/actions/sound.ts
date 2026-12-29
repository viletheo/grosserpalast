import { Action } from "@pendular/common";
import { Empty } from "../schemas/empty.js";
import { Hearing } from "../schemas/sound.js";

export const hearPlace = Action({ input: Hearing, outputs: [Empty] });
