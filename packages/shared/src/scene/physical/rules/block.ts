import { OBJECTS } from "../constants/atoms/objects.js";
import { GEOMETRY } from "../constants/geometry.js";
import { SKIES } from "../constants/skies.js";
import type { SentBackdrop, SentBlock } from "../types/block.js";
import type { BuiltDaylight, RoomSun } from "../types/daylight.js";
import type { BuiltBackdrop, BuiltBlock, PlantPrototype } from "../types/mesh.js";
import type { PlantCrowd } from "../types/plant.js";
import type { LightSource } from "../types/spot-light.js";
import type { Baked } from "../types/surface.js";
import { buildAtom, buildBackdrop, isOneOf, surfacesAround } from "./atoms.js";
import { solidOf } from "./collider.js";
import { crowdDataOf, meshesOf } from "./mesh.js";
import { crowdSolids } from "./outdoors/solids.js";
import { bouncedIn } from "./bounce.js";
import { plantFaces } from "./foliage.js";
import { createScreen, createSunlight, lit } from "./gather.js";
import { crownsOf, plantCrowds, type Planted, plantKey, plantsIn } from "./plants.js";
import { bake } from "./surfaces.js";
import { warped } from "./warp.js";
import { atomOf, backdropAtomsOf, crowdsOf, lightingOf, unpack } from "./wire.js";

export const surfacesOf = (block: SentBlock): Baked[] => {
  const shared = block.shared.map(unpack);
  const lightings = block.lights.map((_, light) => lightingOf(block, light));
  const { skin } = block;
  if (skin) {
    const screen = createScreen(skin.blinds);
    const sunlight = skin.sun && createSunlight(skin.sun, skin.panes, screen, skin.sun.crowns ?? crownsOf(plantedIn(block)));
    const bounced = bouncedIn(skin, screen);
    return block.lights.flatMap((_, light) =>
      lit(
        warped(
          block.atoms.flatMap((atom) => (atom[1] === light ? buildAtom(atomOf(atom, shared)) : [])),
          skin.warp,
        ),
        [...(lightings[light]?.lamps ?? []), ...bounced.lamps],
        bounced.gathered,
        screen,
        sunlight,
      ),
    );
  }
  return block.atoms.flatMap((atom) => {
    const lighting = lightings[atom[1]] ?? lightingOf(block, -1);
    return bake(buildAtom(atomOf(atom, shared)), lighting);
  });
};

export const SHADELESS: readonly string[] = ["window", "overhead", "stripe"];

export const daylightOf = (block: SentBlock): BuiltDaylight | undefined => {
  if (!block.sun) return undefined;
  const shared = block.shared.map(unpack);
  const { ambient, lamps } = lightingOf({ ...block, lights: [block.lamps.map((_, index) => index)] }, 0);
  const built = block.atoms.map((own) => {
    const atom = atomOf(own, shared);
    const surfaces = buildAtom(atom).filter(
      ({ part, glow, alphas }) =>
        glow === undefined && !alphas && part !== "shade" && part !== "hull" && !(part in SKIES),
    );
    return { name: atom.name, surfaces: surfaces.map((surface) => ({ ...surface, glow: 1 })) };
  });
  const casts = ({ name }: { readonly name: string }) =>
    isOneOf(OBJECTS, name) && !SHADELESS.includes(name);
  const flat = { ambient, lamps: [] };
  return {
    sun: unpack(block.sun) as RoomSun,
    ambient,
    lamps: [...lamps].sort((first, second) => second.power - first.power),
    lit: meshesOf(bake(built.flatMap(({ surfaces }) => surfaces), flat)),
    casters: meshesOf(bake(built.filter(casts).flatMap(({ surfaces }) => surfaces), flat)),
  };
};

export const plantedIn = (block: SentBlock): Planted[] => {
  const shared = block.shared.map(unpack);
  return plantsIn(
    block.atoms.flatMap((atom) => (atom[0] === "growth" || atom[0] === "grown" || atom[0] === "land" ? [atomOf(atom, shared)] : [])),
  );
};

export const plantsOf = (block: SentBlock): PlantCrowd[] => {
  const { skin } = block;
  if (!skin) return [];
  const planted = plantedIn(block);
  if (planted.length === 0) return [];
  const every = lightingOf({ ...block, lights: [block.lamps.map((_, index) => index)] }, 0);
  const screen = createScreen(skin.blinds);
  const sunlight = skin.sun && createSunlight(skin.sun, skin.panes, screen, skin.sun.crowns ?? crownsOf(planted));
  const bounced = bouncedIn(skin, screen);
  return plantCrowds(planted, [...every.lamps, ...bounced.lamps], bounced.gathered, screen, skin.warp, sunlight, skin.sun?.tint);
};

export const sourceOf = (block: SentBlock): LightSource | undefined => {
  const { skin } = block;
  if (!skin) return undefined;
  const { blinds, panes, sun } = skin;
  const { lamps, gathered } = bouncedIn(skin, createScreen(blinds));
  const every = lightingOf({ ...block, lights: [block.lamps.map((_, index) => index)] }, 0);
  return {
    lamps: [...every.lamps, ...lamps],
    gathered,
    blinds,
    panes,
    sun: sun && { ...sun, crowns: sun.crowns ?? crownsOf(plantedIn(block)) },
  };
};

export const buildBlock = (block: SentBlock, known: Set<string> = new Set()): BuiltBlock => {
  const surfaces = surfacesOf(block);
  const daylight = daylightOf(block);
  const plants = plantsOf(block);
  const source = sourceOf(block);
  const prototypes = plants.flatMap(({ plant }): PlantPrototype[] => {
    const key = plantKey(plant);
    if (known.has(key)) return [];
    known.add(key);
    return [{ key, meshes: meshesOf(plantFaces(plant)), far: meshesOf(plantFaces(plant, true)) }];
  });
  return {
    key: block.key,
    ...(daylight ? { daylight } : {}),
    ...(source ? { source } : {}),
    ...(block.skin ? { panes: block.skin.panes, auras: block.skin.auras, plants, prototypes } : {}),
    meshes: meshesOf(surfaces, block.skin ? Infinity : GEOMETRY.chunk),
    solid: solidOf(surfaces),
  };
};

export const buildSentBackdrop = (backdrop: SentBackdrop): BuiltBackdrop => {
  const atoms = backdropAtomsOf(backdrop);
  const crowds = crowdsOf(backdrop);
  return {
    key: backdrop.key,
    climate: backdrop.climate,
    meshes: meshesOf(buildBackdrop({ climate: backdrop.climate, atoms })),
    solid: solidOf([...surfacesAround(atoms), ...crowds.flatMap(crowdSolids)]),
    crowds: crowds.map(crowdDataOf),
  };
};
