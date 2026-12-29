import { Action } from "@pendular/common";
import { Empty } from "../schemas/empty.js";
import { Change } from "../schemas/entities.js";

export const changeEntities = Action({ input: Change, outputs: [Empty] });
