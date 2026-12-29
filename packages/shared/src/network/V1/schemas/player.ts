import { zod } from "@pendular/validation-zod";
import { z } from "zod";
import { PLAYER_LIMITS } from "../../../domain/constants/player.js";
import { schema } from "../builders/schema.js";

export const shownName = z.string().min(1).max(PLAYER_LIMITS.name).optional();

export const eyes = z.object({
  position: z.tuple([z.number(), z.number(), z.number()]),
  turn: z.number(),
  tilt: z.number(),
});

export const PlayerView = schema(zod(eyes));

export const PlayerPlace = schema(
  zod(z.object({ position: z.tuple([z.number(), z.number(), z.number()]) })),
);

export const Player = schema(
  zod(
    z.object({
      id: z.string().min(1),
      name: shownName,
      position: z.tuple([z.number(), z.number(), z.number()]),
      turn: z.number(),
      tilt: z.number(),
    }),
  ),
);

export const PlayerName = schema(
  zod(z.object({ name: z.string().trim().max(PLAYER_LIMITS.name) })),
);

export const PlayerId = schema(zod(z.object({ id: z.string().min(1) })));
