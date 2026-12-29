import "@babylonjs/core/Meshes/thinInstanceMesh.js";
import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import type { SubMesh } from "@babylonjs/core/Meshes/subMesh.js";
import { Scene as GameScene } from "@babylonjs/core/scene.js";
import type { Vector } from "../../space/types/vector.js";
import { DOME, HAZE, SUNS } from "../constants/outdoors.js";
import { SCENERY } from "../constants/scenery.js";
import { SKIES } from "../constants/skies.js";
import { trianglesNear } from "../rules/collider.js";
import { meshesOf } from "../rules/mesh.js";
import { sunlit } from "../rules/outdoors/light.js";
import { barriersOf, keysOf, shifted, sideAt } from "../rules/place.js";
import { paneTable } from "../rules/spot-light.js";
import type { SentPlace, SentShift } from "../types/block.js";
import type { GameWorld } from "../types/game-world.js";
import type { BuiltBackdrop, BuiltBlock, CrowdData, MeshData, Triangle } from "../types/mesh.js";
import type { Climate, SceneryName } from "../types/outdoors.js";
import type { PaneTable, ThingLights } from "../types/spot-light.js";
import { createAir } from "./air.js";
import { createDaylight } from "./daylight.js";
import { createFlora } from "./flora.js";
import { createFirstMesh, createMaterials, createMesh, createSkinMesh } from "./materials.js";
import { createFinishes } from "./finishes.js";
import { createSkins } from "./skins.js";
import { createSpotLights } from "./spot-lights.js";

export const MIRROR_FROM = 250;

export const createGameWorld = (game: GameScene): GameWorld & { readonly things: ThingLights } => {
  const materials = createMaterials(game);
  const daylight = createDaylight(game, materials);
  const skins = createSkins(game);
  const flora = createFlora(game, skins);
  const air = createAir(game, skins, flora);
  const spotLights = createSpotLights();
  const finishes = createFinishes(game);
  const rankOf = ({ metadata }: { readonly metadata: Mesh["metadata"] }) =>
    metadata?.first ? 0 : metadata?.crowd ? 1 : metadata?.isSky ? 3 : 2;
  const orderOf = (own: SubMesh) => rankOf(own.getMesh()) * 1e6 + (own.getMesh().material?.uniqueId ?? 0);
  game.setRenderingOrder(0, (first, second) => orderOf(first) - orderOf(second));
  const drawnFrom = (name: string, meshes: readonly MeshData[], panes?: PaneTable): Mesh[] => {
    const drawn = meshes.map((data) =>
      data.lights ? createSkinMesh(name, data, skins, game, panes) : createMesh(name, data, materials, game),
    );
    const first = createFirstMesh(meshes, skins, game);
    const every = first ? [...drawn, first] : drawn;
    every.forEach((mesh) => mesh.setEnabled(false));
    return every;
  };
  const blocks = new Map<string, BuiltBlock & { readonly drawn: readonly Mesh[] }>();
  const backdrops = new Map<string, BuiltBackdrop & { readonly drawn: readonly Mesh[] }>();
  const scenery = new Map<string, readonly Mesh[]>();
  let place: SentPlace = { sides: [], marks: [], closed: [] };
  let barriers: readonly Triangle[] = [];
  let side = -1;
  let eyes: Vector = [0, 0, 0];
  let dome: Mesh | undefined;
  let climate: Climate | undefined;
  let crowded: { readonly key: string; readonly meshes: readonly Mesh[] } | undefined;

  const sceneryOf = (name: SceneryName, own: Climate): readonly Mesh[] => {
    const key = `${name}-${own}`;
    const found =
      scenery.get(key) ??
      meshesOf(sunlit(SCENERY[name](), SUNS[own])).map((data) =>
        createMesh(key, data, materials, game),
      );
    scenery.set(key, found);
    return found;
  };

  const crowd = ({ name, matrices, tints }: CrowdData, own: Climate) =>
    sceneryOf(name, own).map((mesh) => {
      mesh.thinInstanceSetBuffer("matrix", matrices, 16, true);
      mesh.thinInstanceSetBuffer("color", tints, 4, true);
      mesh.alwaysSelectAsActiveMesh = true;
      return mesh;
    });

  const domeFor = (own: Climate): Mesh => {
    dome ??= CreateSphere(
      "dome",
      { diameter: DOME * 2, segments: 12, sideOrientation: Mesh.BACKSIDE },
      game,
    );
    dome.material = materials[own];
    dome.isPickable = false;
    dome.alwaysSelectAsActiveMesh = true;
    return dome;
  };

  const showOutdoors = (key: string | null) => {
    const own = key === null ? undefined : backdrops.get(key);
    backdrops.forEach(({ drawn }, other) => drawn.forEach((mesh) => mesh.setEnabled(other === key)));
    if (own && crowded?.key !== own.key) {
      scenery.forEach((meshes) => meshes.forEach((mesh) => mesh.setEnabled(false)));
      crowded = { key: own.key, meshes: own.crowds.flatMap((data) => crowd(data, own.climate)) };
    }
    crowded?.meshes.forEach((mesh) => mesh.setEnabled(own !== undefined));
    climate = own?.climate;
    if (climate) domeFor(climate).setEnabled(true);
    else dome?.setEnabled(false);
    const haze = climate && HAZE[climate];
    game.fogMode = GameScene.FOGMODE_EXP2;
    if (haze) game.fogColor = Color3.FromArray([...haze.color]);
    game.fogDensity = haze?.density ?? 0;
  };

  const isStaged = () => place.sides.length === 0 || (place.sides[side] ?? place.sides[0])?.own !== undefined;

  const turnTo = (next: number) => {
    if (next === side) return;
    side = next;
    const own = place.sides[side] ?? place.sides[0];
    const shown = new Set(own?.blocks);
    blocks.forEach(({ drawn, meshes }, key) =>
      drawn.forEach((mesh, index) => {
        const part = meshes[index]?.part;
        const isSky = part !== undefined && part in SKIES;
        mesh.setEnabled(shown.has(key) && !(isSky && own?.backdrop));
      }),
    );
    daylight.show(shown);
    spotLights.show(shown);
    flora.show(shown);
    showOutdoors(own?.backdrop ?? null);
    const casters = [
      ...[...blocks].flatMap(([key, { drawn }]) => (shown.has(key) ? drawn : [])),
      ...(own?.backdrop ? (backdrops.get(own.backdrop)?.drawn ?? []) : []),
    ];
    const lit = [...blocks].flatMap(([key, block]) => (shown.has(key) ? [block] : []));
    air.breathe(own?.own?.air, {
      casters: casters.filter(({ metadata }) => metadata?.casts === true),
      panes: lit.flatMap(({ panes = [] }) => panes),
      auras: lit.flatMap(({ auras = [] }) => auras),
      frontier: own?.own?.frontier ?? [],
    });
  };

  const surroundings = (low: Vector, high: Vector): readonly Triangle[] => {
    const { backdrop } = place.sides[side] ?? place.sides[0] ?? {};
    const own = backdrop ? backdrops.get(backdrop) : undefined;
    return own ? trianglesNear(own.solid, low, high) : [];
  };

  return {
    things: {
      isStaged,
      paint: (finish) => (isStaged() ? skins.thing(finish) : undefined) ?? finishes(finish),
      at: spotLights.at,
    },
    addBlock(block) {
      if (blocks.has(block.key)) return;
      flora.learn(block.prototypes ?? []);
      flora.add(block.key, block.plants ?? []);
      blocks.set(block.key, { ...block, drawn: drawnFrom("block", block.meshes, paneTable(block.panes ?? [])) });
      if (block.source) spotLights.add(block.key, block.source);
      if (block.daylight) daylight.add(block.key, block.daylight);
    },
    addBackdrop(backdrop) {
      if (backdrops.has(backdrop.key)) return;
      backdrops.set(backdrop.key, { ...backdrop, drawn: drawnFrom("outdoors", backdrop.meshes) });
    },
    has: (key) => blocks.has(key) || backdrops.has(key),
    keep(keys) {
      const used = keysOf(place);
      [blocks, backdrops].forEach((table) =>
        table.forEach(({ drawn }, key) => {
          if (keys.has(key) || used.has(key)) return;
          drawn.forEach((mesh) => mesh.dispose());
          daylight.remove(key);
          spotLights.remove(key);
          flora.remove(key);
          table.delete(key);
        }),
      );
    },
    show(next, space) {
      const before = space ?? place.sides[side]?.own?.space;
      place = next;
      barriers = barriersOf(next);
      side = -1;
      const same = next.sides.findIndex(({ own }) => own !== undefined && own.space === before);
      turnTo(next.sides[0]?.own ? Math.max(0, same) : sideAt(next, eyes));
    },
    look(next): SentShift | undefined {
      eyes = next;
      spotLights.renew();
      const own = place.sides[side]?.own;
      if (own) {
        const wanted = own.shift ? sideAt({ ...place, marks: own.marks }, next) : side;
        if (wanted !== side && own.shift) {
          eyes = shifted(own.shift, next);
          turnTo(wanted);
          air.look(eyes);
          return own.shift;
        }
        air.look(next);
        return undefined;
      }
      if (place.sides.length > 1) turnTo(sideAt(place, next));
      if (climate) dome?.position.set(...next);
      return undefined;
    },
    isEmpty: () => place.sides.length === 0,
    mirror(at) {
      const here = place.sides[side]?.own;
      if (!here?.shift) return undefined;
      const [x, , z] = eyes;
      const away = Math.hypot(at[0] - x, at[2] - z);
      if (away < MIRROR_FROM) return undefined;
      const there = place.sides.find(({ own }) => own !== undefined && own !== here)?.own;
      return there?.shift ?? undefined;
    },
    near(low, high) {
      const { own, blocks: shown = [] } = place.sides[side] ?? {};
      return [
        ...(own ? shown : [...keysOf(place)]).flatMap((key) => {
          const block = blocks.get(key);
          return block ? trianglesNear(block.solid, low, high) : [];
        }),
        ...surroundings(low, high),
        ...(own ? barriersOf(own) : barriers),
      ];
    },
    dispose() {
      blocks.forEach((_, key) => daylight.remove(key));
      [blocks, backdrops].forEach((table) => {
        table.forEach(({ drawn }) => drawn.forEach((mesh) => mesh.dispose()));
        table.clear();
      });
      scenery.forEach((meshes) => meshes.forEach((mesh) => mesh.dispose()));
      scenery.clear();
      dome?.dispose();
      flora.dispose();
      air.dispose();
    },
  };
};
