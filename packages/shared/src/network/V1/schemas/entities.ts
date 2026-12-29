import { zod } from "@pendular/validation-zod";
import { z } from "zod";
import type { SentChange } from "../../../scene/physical/types/graphic.js";
import { schema } from "../builders/schema.js";

export const vector = z.tuple([z.number(), z.number(), z.number()]);

export const turn = z.tuple([z.number(), z.number(), z.number(), z.number()]);

export const flatPoint = z.tuple([z.number(), z.number()]);

export const shape = z.union([
  z.object({ kind: z.literal("box"), bevel: z.number().min(0).optional() }),
  z.object({ kind: z.enum(["sphere", "shade"]) }),
  z.object({
    kind: z.literal("polyhedron"),
    points: z.array(vector).min(4),
    faces: z.array(z.array(z.number().int().min(0)).min(3)).min(4),
  }),
  z.object({
    kind: z.literal("lathe"),
    profile: z.array(flatPoint).min(2),
    sides: z.number().int().min(3).max(96).optional(),
  }),
  z.object({
    kind: z.literal("plate"),
    outline: z.array(flatPoint).min(3),
    bevel: z.number().min(0).optional(),
  }),
  z.object({ kind: z.literal("stamp"), text: z.string().max(40), ring: z.boolean() }),
]);

export const motion = z
  .array(
    z.object({
      at: z.number(),
      position: vector,
      arrives: vector,
      leaves: vector,
      turn,
    }),
  );

export const bends = z
  .array(
    z.object({
      at: z.number(),
      long: z.number().positive(),
      way: z.enum(["to", "from", "there", "push", "impact"]),
      axis: vector,
      along: z.number().min(0).max(3),
      across: z.number().min(0).max(3),
      pivot: vector,
      shift: vector,
      isOwn: z.boolean().optional(),
    }),
  )
  .max(120);

export const turning = z.object({
  axis: z.enum(["x", "y", "z"]),
  keys: z
    .array(
      z.object({ at: z.number(), angle: z.number(), arrives: z.number(), leaves: z.number() }),
    )
    .min(1),
});

const heard = {
  at: z.number(),
  gain: z.number().min(0).max(4),
  pace: z.number().min(0.05).max(8),
  tone: z.number().min(20).max(24_000),
};

const sound = z.number().int().min(0);

const texture = {
  ...heard,
  way: z.enum(["roll", "rub", "air"]),
  sound,
  other: sound.nullable(),
};

export const voices = z
  .array(
    z.union([
      z.object({ ...texture, long: z.number().positive().max(10_000) }),
      z.object({
        ...heard,
        sound,
        take: z.number().min(0),
        ring: z.number().min(0.05).max(2),
        colors: z.array(z.tuple([z.number().min(20).max(20_000), z.number().min(-24).max(24)])).max(4),
      }),
    ]),
  )
  .max(120);

export const hum = z.array(z.object(texture));

export const graphic = z
  .object({
    parent: z.number().int().nullable(),
    shape: shape.nullable(),
    position: vector,
    turn,
    scale: vector,
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    material: z.enum(["paint", "wood", "metal", "rubber", "plastic", "leather", "fabric", "glow"]),
    rough: z.number().min(0).max(0.1),
    turns: z.boolean(),
    soft: z.number().min(0).max(1),
    motion,
    bends,
    turning: turning.nullable(),
    voices,
    hum,
  })
  .partial()
  .extend({ id: z.number().int() });

export const Change = schema(
  zod(
    z.object({
      at: z.number(),
      changed: z.object({ graphic: z.array(graphic).optional() }),
      gone: z.array(z.number().int()),
      settles: z.array(z.number().int()).optional(),
    }) as unknown as z.ZodType<SentChange>,
  ),
);
