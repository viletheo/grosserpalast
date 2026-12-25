import { zod } from "@pendular/validation-zod";
import { z } from "zod";
import { schema } from "../builders/schema.js";

export const PlayerView = schema(
  zod(
    z.object({
      position: z.tuple([z.number(), z.number(), z.number()]),
      turn: z.number(),
      tilt: z.number(),
    }),
  ),
);

export const PlayerPlace = schema(
  zod(z.object({ position: z.tuple([z.number(), z.number(), z.number()]) })),
);

export const Player = schema(
  zod(
    z.object({
      id: z.string().min(1),
      position: z.tuple([z.number(), z.number(), z.number()]),
      turn: z.number(),
      tilt: z.number(),
    }),
  ),
);

export const PlayerId = schema(zod(z.object({ id: z.string().min(1) })));
