import { zod } from "@pendular/validation-zod";
import { z } from "zod";
import { schema } from "../builders/schema.js";

export const Moment = schema(zod(z.object({ at: z.number() })));
