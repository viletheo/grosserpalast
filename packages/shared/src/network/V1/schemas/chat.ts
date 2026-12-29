import { zod } from "@pendular/validation-zod";
import { z } from "zod";
import { schema } from "../builders/schema.js";
import { shownName } from "./player.js";

export const ChatText = schema(zod(z.object({ text: z.string().trim().min(1).max(200) })));

export const ChatMessage = schema(
  zod(
    z.object({ id: z.string().min(1), name: shownName, text: z.string().min(1).max(200) }),
  ),
);
