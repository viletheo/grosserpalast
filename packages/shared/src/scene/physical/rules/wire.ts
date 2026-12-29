import { rightOf, opposite } from "../../space/rules/vector.js";
import type { PathPoint } from "../../space/types/path.js";
import type { Vector } from "../../space/types/vector.js";
import type { Atom, BackdropAtom } from "../types/atom.js";
import type { SentAtom, SentBackdrop, SentBlock } from "../types/block.js";
import type { ReachedCrowd } from "../types/outdoors.js";
import type { Frame, Lighting } from "../types/surface.js";

export const rounded = (value: number, digits = 3): number => {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale + 0;
};

export const isFrame = (value: object): value is Frame => "origin" in value && "out" in value;

export const isPathPoint = (value: object): value is PathPoint =>
  "position" in value && "forward" in value;

export const spotOf = ([x, y, z]: Vector, way: Vector): number[] => [
  rounded(x),
  rounded(y),
  rounded(z),
  rounded(Math.atan2(way[0], way[2]), 5),
];

export const pack = (value: unknown): unknown => {
  if (typeof value === "number") return rounded(value);
  if (Array.isArray(value)) return value.map(pack);
  if (typeof value !== "object" || value === null) return value;
  if (isFrame(value)) return { at: spotOf(value.origin, value.out) };
  if (isPathPoint(value)) return { on: spotOf(value.position, value.forward) };
  return Object.fromEntries(Object.entries(value).map(([key, own]) => [key, pack(own)]));
};

export const unpack = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(unpack);
  if (typeof value !== "object" || value === null) return value;
  const spot = "at" in value ? value.at : "on" in value ? value.on : undefined;
  if (Array.isArray(spot)) {
    const [x = 0, y = 0, z = 0, turn = 0] = spot as readonly number[];
    const [place, way]: [Vector, Vector] = [[x, y, z], [Math.sin(turn), 0, Math.cos(turn)]];
    return "at" in value
      ? { origin: place, out: way, right: rightOf(opposite(way)) }
      : { position: place, forward: way };
  }
  return Object.fromEntries(Object.entries(value).map(([key, own]) => [key, unpack(own)]));
};

export const atomOf = ([name, , ...args]: SentAtom, shared: readonly unknown[]): Atom =>
  ({
    name,
    args: args.map((own) =>
      typeof own === "object" && own !== null && "same" in own
        ? shared[Number(own.same)]
        : unpack(own),
    ),
  }) as unknown as Atom;

export const lightingOf = (
  { lamps, lights, ambient, changing }: SentBlock,
  light: number,
): Lighting => {
  const [red = 0, green = 0, blue = 0] = ambient;
  return {
    ambient: [red, green, blue],
    ...(changing.length > 0
      ? {
          changing: {
            samples: changing.map(([x = 0, y = 0, z = 0, r = 0, g = 0, b = 0]) => ({
              position: [x, y, z],
              light: [r, g, b],
            })),
          },
        }
      : {}),
    lamps: (lights[light] ?? []).flatMap((index) => {
      const [x = 0, y = 0, z = 0, r = 0, g = 0, b = 0, power = 0] = lamps[index] ?? [];
      return power === 0 ? [] : [{ position: [x, y, z], tint: [r, g, b], power }];
    }),
  };
};

export const backdropAtomsOf = ({ atoms }: SentBackdrop): BackdropAtom[] =>
  atoms.map(([name, ...args]) => ({ name, args: args.map(unpack) }) as unknown as BackdropAtom);

export const crowdsOf = ({ crowds }: SentBackdrop): ReachedCrowd[] =>
  crowds.map(([name, places, reached]) => ({
    name,
    reached,
    placements: Array.from({ length: places.length / 8 }, (_, index) => {
      const [x = 0, y = 0, z = 0, turn = 0, size = 1, r = 1, g = 1, b = 1] = places.slice(
        index * 8,
        index * 8 + 8,
      );
      return { position: [x, y, z], turn, size, tint: [r, g, b] };
    }),
  }));
