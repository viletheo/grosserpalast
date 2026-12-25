import { zod } from "@pendular/validation-zod";
import { z } from "zod";
import type { SentBackdrop, SentBlock, SentPlace } from "../../../scene/physical/types/block.js";
import { schema } from "../builders/schema.js";

export const key = z.string().min(1).max(64);

export const numbers = z.array(z.number());

export const Preparation = schema(
  zod(
    z.object({
      blocks: z.array(
        z.object({
          key,
          atoms: z.array(z.array(z.unknown())),
          shared: z.array(z.unknown()),
          lamps: z.array(numbers),
          lights: z.array(numbers),
          ambient: numbers,
          changing: z.array(numbers),
        }) as unknown as z.ZodType<SentBlock>,
      ),
      backdrops: z.array(
        z.object({
          key,
          hour: z.enum(["day", "night"]),
          atoms: z.array(z.array(z.unknown())),
          crowds: z.array(z.tuple([z.string(), numbers])),
        }) as unknown as z.ZodType<SentBackdrop>,
      ),
      keep: z.array(key),
    }),
  ),
);

export const Place = schema(
  zod(
    z.object({
      sides: z.array(z.object({ blocks: z.array(key), backdrop: key.nullable() })),
      marks: z.array(z.tuple([z.number(), z.number(), z.number(), z.number()])),
      closed: z.array(
        z.tuple([
          z.tuple([z.number(), z.number(), z.number()]),
          z.tuple([z.number(), z.number(), z.number()]),
          z.number(),
        ]),
      ),
    }) as unknown as z.ZodType<SentPlace>,
  ),
);
