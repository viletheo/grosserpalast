import assert from "node:assert/strict";
import { test } from "node:test";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js";
import { Scene } from "@babylonjs/core/scene.js";
import { TEXTURES } from "@rabbithxle/shared/scene/physical/constants/textures";
import { createMaterials } from "@rabbithxle/shared/scene/physical/factories/materials";
import type { TextureName } from "@rabbithxle/shared/scene/physical/types/surface";

test("the material table covers every procedural finish", () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  try {
    const materials = createMaterials(scene);
    for (const name of Object.keys(TEXTURES) as TextureName[]) {
      const { width, height } = TEXTURES[name];
      assert.equal(materials[name].name, name);
      const [texture] = materials[name].getActiveTextures();
      assert.equal(texture?.getSize().width, width);
      assert.equal(texture?.getSize().height, height);
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});
