import type { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import type { Scene as GameScene } from "@babylonjs/core/scene.js";
import type { Vector } from "../../space/types/vector.js";
import { awayFrom, clumpsOf, isFarFrom, isWithin, marginAt, reachOf, type Side } from "../rules/clumps.js";
import { plantKey } from "../rules/plants.js";
import type { PlantPrototype } from "../types/mesh.js";
import type { Clump, PlantCrowd } from "../types/plant.js";
import { createSownMesh, sow } from "./materials.js";
import type { SkinMaterials } from "./skins.js";

export type FloraKeeper = {
  readonly learn: (prototypes: readonly PlantPrototype[]) => void;
  readonly add: (key: string, crowds: readonly PlantCrowd[]) => void;
  readonly remove: (key: string) => void;
  readonly show: (keys: ReadonlySet<string>) => void;
  readonly cast: (isLit: (clump: Clump) => boolean) => readonly Mesh[];
  readonly dispose: () => void;
};

type Species = {
  readonly reach: number;
  readonly near: readonly Mesh[];
  readonly far: readonly Mesh[];
  readonly casting: readonly Mesh[];
  clumps: readonly Clump[];
  held: ReadonlyMap<Clump, boolean>;
  isStale: boolean;
};

export const createFlora = (game: GameScene, skins: SkinMaterials): FloraKeeper => {
  const species = new Map<string, Species>();
  const blocks = new Map<string, ReadonlyMap<string, readonly Clump[]>>();

  const watch = game.onBeforeActiveMeshesEvaluationObservable.add(() => {
    const { x = 0, y = 0, z = 0 } = game.activeCamera?.globalPosition ?? {};
    const sides = game.frustumPlanes.map(({ normal, d }): Side => [normal.x, normal.y, normal.z, d]);
    const eyes: Vector = [x, y, z];
    species.forEach((own) => {
      const isSettled = (clump: Clump) => {
        const wasFar = own.held.get(clump);
        return wasFar === undefined ? !isWithin(sides, clump) : wasFar === isFarFrom(eyes, clump, wasFar);
      };
      if (!own.isStale && own.clumps.every(isSettled)) return;
      const held = own.clumps
        .filter((clump) => isWithin(sides, clump, marginAt(eyes, clump)))
        .sort((first, second) => awayFrom(eyes, first) - awayFrom(eyes, second));
      own.held = new Map(held.map((clump) => [clump, isFarFrom(eyes, clump, own.held.get(clump) ?? false)]));
      own.isStale = false;
      sow(own.near, held.filter((clump) => own.held.get(clump) === false));
      sow(own.far, held.filter((clump) => own.held.get(clump) === true));
    });
  });

  return {
    learn(prototypes) {
      prototypes.forEach(({ key, meshes, far }) => {
        if (species.has(key)) return;
        species.set(key, {
          reach: Math.max(0, ...meshes.map(({ positions }) => reachOf(positions))),
          near: meshes.map((data) => createSownMesh("plants", data, skins, game, false)),
          far: far.map((data) => createSownMesh("far-plants", data, skins, game, false)),
          casting: far.map((data) => createSownMesh("plant-shadows", data, skins, game, true)),
          clumps: [],
          held: new Map(),
          isStale: false,
        });
      });
    },
    add(key, crowds) {
      blocks.set(
        key,
        new Map(
          crowds.map((crowd) => {
            const plant = plantKey(crowd.plant);
            return [plant, clumpsOf(crowd, species.get(plant)?.reach ?? 0)];
          }),
        ),
      );
    },
    remove(key) {
      blocks.delete(key);
    },
    show(keys) {
      const shown = [...blocks].flatMap(([key, crowds]) => (keys.has(key) ? [crowds] : []));
      species.forEach((own, plant) => {
        own.clumps = shown.flatMap((crowds) => crowds.get(plant) ?? []);
        own.isStale = true;
      });
    },
    cast: (isLit) =>
      [...species.values()].flatMap((own) => {
        const lit = own.clumps.filter(isLit);
        sow(own.casting, lit);
        return lit.length > 0 ? own.casting : [];
      }),
    dispose() {
      game.onBeforeActiveMeshesEvaluationObservable.remove(watch);
      species.forEach(({ near, far, casting }) => [...near, ...far, ...casting].forEach((mesh) => mesh.dispose()));
      species.clear();
      blocks.clear();
    },
  };
};
