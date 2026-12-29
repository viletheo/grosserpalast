import { zod } from "@pendular/validation-zod";
import { z } from "zod";
import { BUTTONS } from "../../../remote/constants/buttons.js";
import type { SentHand } from "../../../remote/types/remote.js";
import { schema } from "../builders/schema.js";
import { graphic } from "./entities.js";
import { eyes } from "./player.js";

export const button = z.enum(BUTTONS);

export const room = z.object({ ahead: z.number().min(0), clear: z.number().min(0) });

export const push = z.object({
  from: z.number().min(0),
  paces: z.tuple([z.number().min(0), z.number().min(0)]),
  long: z.number().positive(),
});

export const Signal = schema(
  zod(
    z.object({
      id: z.number().int().min(1),
      button,
      isUp: z.boolean().optional(),
      at: z.number(),
      offer: z.number().int().optional(),
      eyes: eyes.optional(),
    }),
  ),
);

export const Hand = schema(
  zod(
    z.object({
      offers: z.array(
        z.object({
          id: z.number().int(),
          button,
          graphic: z.array(graphic),
          gone: z.array(z.number().int()),
          room: room.optional(),
          push: push.optional(),
        }),
      ),
      rooms: z.array(room.extend({ id: z.number().int() })).optional(),
      gone: z.array(z.number().int()),
    }) as unknown as z.ZodType<SentHand>,
  ),
);
