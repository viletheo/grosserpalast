import { zod } from "@pendular/validation-zod";
import { z } from "zod";
import { schema } from "../builders/schema.js";

export const Empty = schema(zod(z.object({})));
