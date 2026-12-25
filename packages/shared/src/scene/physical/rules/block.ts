import { GEOMETRY } from "../constants/geometry.js";
import type { SentBackdrop, SentBlock } from "../types/block.js";
import type { BuiltBackdrop, BuiltBlock } from "../types/mesh.js";
import type { Baked } from "../types/surface.js";
import { buildAtom, buildBackdrop } from "./atoms.js";
import { solidOf } from "./collider.js";
import { crowdDataOf, meshesOf } from "./mesh.js";
import { bake } from "./surfaces.js";
import { atomOf, backdropAtomsOf, crowdsOf, lightingOf, unpack } from "./wire.js";

export const surfacesOf = (block: SentBlock): Baked[] => {
  const shared = block.shared.map(unpack);
  const lightings = block.lights.map((_, light) => lightingOf(block, light));
  return block.atoms.flatMap((atom) => {
    const lighting = lightings[atom[1]] ?? lightingOf(block, -1);
    return bake(buildAtom(atomOf(atom, shared)), lighting);
  });
};

export const buildBlock = (block: SentBlock): BuiltBlock => {
  const surfaces = surfacesOf(block);
  return {
    key: block.key,
    meshes: meshesOf(surfaces, GEOMETRY.chunk),
    solid: solidOf(surfaces),
  };
};

export const buildSentBackdrop = (backdrop: SentBackdrop): BuiltBackdrop => ({
  key: backdrop.key,
  hour: backdrop.hour,
  meshes: meshesOf(
    buildBackdrop({ hour: backdrop.hour, atoms: backdropAtomsOf(backdrop) }),
  ),
  crowds: crowdsOf(backdrop).map(crowdDataOf),
});
