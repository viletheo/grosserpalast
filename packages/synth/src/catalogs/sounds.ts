import { createCatalog } from "@rabbithxle/shared/catalog/factories/catalog";
import { takensOf } from "../rules/sound-set.js";
import * as sets from "../sets/index.js";
import type { SoundSet } from "../types/sound.js";

export const SETS = createCatalog({ sets: sets as Readonly<Record<string, SoundSet>> });

export const SOUNDS = createCatalog(
  Object.fromEntries(Object.entries(sets).map(([name, own]) => [name, takensOf(own)])),
);
