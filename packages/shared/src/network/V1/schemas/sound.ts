import { zod } from "@pendular/validation-zod";
import { z } from "zod";
import type { SentHearing } from "../../../scene/sound/types/hearing.js";
import { schema } from "../builders/schema.js";
import { vector } from "./entities.js";

const gain = z.number().min(0).max(4);

const echo = z.object({
  long: z.tuple([z.number().positive().max(20), z.number().positive().max(20)]),
  gain,
  bounces: z.array(z.tuple([z.number().min(0).max(1), gain])).max(16),
});

const heard = z.object({
  echo,
  corners: z.array(vector),
  ways: z.array(
    z.tuple([
      gain,
      gain,
      z.number().min(20).max(24_000),
      z.number().int().min(-1),
      z.number().min(0),
    ]),
  ),
  to: z.array(z.number().int().min(0)),
});

const spread = z.object({
  low: vector,
  counts: vector,
  apart: z.number().positive(),
  runs: z.array(z.number().int().min(-1)),
});

export const Hearing = schema(
  zod(
    z.object({
      place: z.string().max(80),
      from: z.number().int().min(-1),
      spread: spread.optional(),
      heard: heard.optional(),
    }) as unknown as z.ZodType<SentHearing>,
  ),
);
