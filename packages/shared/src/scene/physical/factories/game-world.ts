import "@babylonjs/core/Meshes/thinInstanceMesh.js";
import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { Scene as GameScene } from "@babylonjs/core/scene.js";
import type { Vector } from "../../space/types/vector.js";
import { DOME, HAZE, SUNS } from "../constants/outdoors.js";
import { SCENERY } from "../constants/scenery.js";
import { trianglesNear } from "../rules/collider.js";
import { meshesOf } from "../rules/mesh.js";
import { sunlit } from "../rules/outdoors/light.js";
import { barriersOf, keysOf, sideAt } from "../rules/place.js";
import type { SentPlace } from "../types/block.js";
import type { GameWorld } from "../types/game-world.js";
import type { BuiltBackdrop, BuiltBlock, CrowdData, Triangle } from "../types/mesh.js";
import type { Hour, SceneryName } from "../types/outdoors.js";
import { createMaterials, createMesh } from "./materials.js";

export const createGameWorld = (game: GameScene): GameWorld => {
  const materials = createMaterials(game);
  const blocks = new Map<string, BuiltBlock & { readonly drawn: readonly Mesh[] }>();
  const backdrops = new Map<string, BuiltBackdrop & { readonly drawn: readonly Mesh[] }>();
  const scenery = new Map<string, readonly Mesh[]>();
  let place: SentPlace = { sides: [], marks: [], closed: [] };
  let barriers: readonly Triangle[] = [];
  let side = -1;
  let eyes: Vector = [0, 0, 0];
  let dome: Mesh | undefined;
  let hour: Hour | undefined;
  let crowded: { readonly key: string; readonly meshes: readonly Mesh[] } | undefined;

  const sceneryOf = (name: SceneryName, own: Hour): readonly Mesh[] => {
    const key = `${name}-${own}`;
    const found =
      scenery.get(key) ??
      meshesOf(sunlit(SCENERY[name](), SUNS[own])).map((data) =>
        createMesh(key, data, materials, game),
      );
    scenery.set(key, found);
    return found;
  };

  const crowd = ({ name, matrices, tints }: CrowdData, own: Hour) =>
    sceneryOf(name, own).map((mesh) => {
      mesh.thinInstanceSetBuffer("matrix", matrices, 16, true);
      mesh.thinInstanceSetBuffer("color", tints, 4, true);
      mesh.alwaysSelectAsActiveMesh = true;
      return mesh;
    });

  const domeFor = (own: Hour): Mesh => {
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
      crowded = { key: own.key, meshes: own.crowds.flatMap((data) => crowd(data, own.hour)) };
    }
    crowded?.meshes.forEach((mesh) => mesh.setEnabled(own !== undefined));
    hour = own?.hour;
    if (hour) domeFor(hour).setEnabled(true);
    else dome?.setEnabled(false);
    const { color, density } = HAZE[hour ?? "day"];
    game.fogMode = GameScene.FOGMODE_EXP2;
    game.fogColor = Color3.FromArray([...color]);
    game.fogDensity = hour ? density : 0;
  };

  const turnTo = (next: number) => {
    if (next === side) return;
    side = next;
    const own = place.sides[side] ?? place.sides[0];
    const shown = new Set(own?.blocks);
    blocks.forEach(({ drawn, meshes }, key) =>
      drawn.forEach((mesh, index) => {
        const part = meshes[index]?.part;
        const isSky = part === "day" || part === "night";
        mesh.setEnabled(shown.has(key) && !(isSky && own?.backdrop));
      }),
    );
    showOutdoors(own?.backdrop ?? null);
  };

  return {
    addBlock(block) {
      if (blocks.has(block.key)) return;
      const drawn = block.meshes.map((data) => {
        const mesh = createMesh("block", data, materials, game);
        mesh.setEnabled(false);
        return mesh;
      });
      blocks.set(block.key, { ...block, drawn });
    },
    addBackdrop(backdrop) {
      if (backdrops.has(backdrop.key)) return;
      const drawn = backdrop.meshes.map((data) => {
        const mesh = createMesh("outdoors", data, materials, game);
        mesh.setEnabled(false);
        return mesh;
      });
      backdrops.set(backdrop.key, { ...backdrop, drawn });
    },
    has: (key) => blocks.has(key) || backdrops.has(key),
    keep(keys) {
      const used = keysOf(place);
      [blocks, backdrops].forEach((table) =>
        table.forEach(({ drawn }, key) => {
          if (keys.has(key) || used.has(key)) return;
          drawn.forEach((mesh) => mesh.dispose());
          table.delete(key);
        }),
      );
    },
    show(next) {
      place = next;
      barriers = barriersOf(next);
      side = -1;
      turnTo(sideAt(next, eyes));
    },
    look(next) {
      eyes = next;
      if (place.sides.length > 1) turnTo(sideAt(place, next));
      if (hour) dome?.position.set(...next);
    },
    isEmpty: () => place.sides.length === 0,
    near: (low, high) => [
      ...[...keysOf(place)].flatMap((key) => {
        const block = blocks.get(key);
        return block ? trianglesNear(block.solid, low, high) : [];
      }),
      ...barriers,
    ],
    dispose() {
      [blocks, backdrops].forEach((table) => {
        table.forEach(({ drawn }) => drawn.forEach((mesh) => mesh.dispose()));
        table.clear();
      });
      scenery.forEach((meshes) => meshes.forEach((mesh) => mesh.dispose()));
      scenery.clear();
      dome?.dispose();
    },
  };
};
