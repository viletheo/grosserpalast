import { zod } from "@pendular/validation-zod";
import { z } from "zod";
import { SKIES } from "../../../scene/physical/constants/skies.js";
import type { Climate } from "../../../scene/physical/types/outdoors.js";
import type { SentBackdrop, SentBlock, SentPlace } from "../../../scene/physical/types/block.js";
import { schema } from "../builders/schema.js";

export const key = z.string().min(1).max(64);

export const numbers = z.array(z.number());

export const three = z.tuple([z.number(), z.number(), z.number()]);

export const two = z.tuple([z.number(), z.number()]);

export const sun = z.object({
  toward: three,
  tint: three,
  power: z.number().min(0),
  leaves: z.number().min(0).max(1),
  haze: z.number().min(0),
  openings: z
    .array(z.object({ frame: z.object({ at: numbers }), size: two, panes: two }))
    .min(1)
    .max(8),
  low: three,
  high: three,
});

export const air = z.object({
  hour: z.enum(["afternoon", "evening", "none"]),
  haze: three,
  density: z.number().min(0),
  exposure: z.number().min(0),
  sun: three,
  toward: three,
  isOpen: z.boolean(),
  dapple: z.number().min(0).max(1),
  beam: z.number().min(0),
  aura: z.number().min(0),
  isRich: z.boolean(),
});

export const mark = z.tuple([z.number(), z.number(), z.number(), z.number()]);

export const closed = z.array(z.tuple([three, three, z.number()]));

export const space = z.object({
  space: z.number(),
  air,
  marks: z.array(mark),
  shift: mark.nullable(),
  frontier: z.array(three),
  closed,
});

export const skin = z.object({
  gathered: z.object({ ambient: three, sky: three, rim: three, reach: z.number().min(0) }),
  blinds: z.array(
    z.object({ low: three, high: three, walls: numbers, slabs: z.array(z.tuple([z.number(), z.array(numbers)])) }),
  ),
  panes: z.array(numbers.length(9)),
  auras: z.array(numbers),
  warp: z.number().min(0),
  sun: z.object({ toward: three, tint: three, isOpen: z.boolean(), crowns: z.array(mark).optional() }).optional(),
});

export const climates = Object.keys(SKIES) as [Climate, ...Climate[]];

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
          sun: sun.optional(),
          skin: skin.optional(),
        }) as unknown as z.ZodType<SentBlock>,
      ),
      backdrops: z.array(
        z.object({
          key,
          climate: z.enum(climates),
          atoms: z.array(z.array(z.unknown())),
          crowds: z.array(z.tuple([z.string(), numbers, z.number()])),
        }) as unknown as z.ZodType<SentBackdrop>,
      ),
      keep: z.array(key),
    }),
  ),
);

export const Place = schema(
  zod(
    z.object({
      sides: z.array(z.object({ blocks: z.array(key), backdrop: key.nullable(), own: space.optional() })),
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
