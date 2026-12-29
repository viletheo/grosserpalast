import { BACKDROPS } from "../constants/atoms/backdrops.js";
import { OBJECTS } from "../constants/atoms/objects.js";
import { PARTS } from "../constants/atoms/parts.js";
import { SUNS } from "../constants/outdoors.js";
import type { Atom, BackdropAtom } from "../types/atom.js";
import type { Outdoors } from "../types/outdoors.js";
import type { Baked, Surface } from "../types/surface.js";
import { loose } from "./collider.js";
import { sunlit } from "./outdoors/light.js";

export const isOneOf = <Table extends object>(
  table: Table,
  name: PropertyKey,
): name is keyof Table => Object.hasOwn(table, name);

export const buildAtom = ({ name, args }: Atom): Surface[] => {
  const build = (builder: (...input: never[]) => Surface[]) =>
    builder(...(args as unknown as never[]));
  return isOneOf(OBJECTS, name) ? loose(build(OBJECTS[name])) : build(PARTS[name]);
};

export const surfacesAround = (atoms: readonly BackdropAtom[]): Surface[] =>
  atoms.flatMap(({ name, args }) => {
    const build: (...input: never[]) => Surface[] = BACKDROPS[name];
    const surfaces = build(...(args as unknown as never[]));
    return name === "land" ? surfaces : loose(surfaces);
  });

export const buildBackdrop = ({ climate, atoms }: Pick<Outdoors, "climate" | "atoms">): Baked[] =>
  sunlit(surfacesAround(atoms), SUNS[climate]);
