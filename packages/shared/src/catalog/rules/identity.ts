import type { CatalogId } from "../types/catalog.js";

const BASIS = 0x811c9dc5;
const PRIME = 0x01000193;

export const identityOf = (path: string): CatalogId =>
  [...path].reduce((sum, letter) => Math.imul(sum ^ (letter.codePointAt(0) ?? 0), PRIME) >>> 0, BASIS);
