import assert from "node:assert/strict";
import { test } from "node:test";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js";
import { Scene as GameScene } from "@babylonjs/core/scene.js";
import { SCENERY } from "@rabbithxle/shared/scene/physical/constants/scenery";
import { SKIES } from "@rabbithxle/shared/scene/physical/constants/skies";
import { createGameWorld } from "@rabbithxle/shared/scene/physical/factories/game-world";
import { buildBlock, buildSentBackdrop } from "@rabbithxle/shared/scene/physical/rules/block";
import type { SentBackdrop, SentBlock } from "@rabbithxle/shared/scene/physical/types/block";
import type { Climate, SceneryName } from "@rabbithxle/shared/scene/physical/types/outdoors";

const LOOK = { part: "plain", color: [1, 1, 1], scale: 1 } as const;

const FAR = (Object.keys(SCENERY) as SceneryName[])[0] as SceneryName;

const CLIMATE = (Object.keys(SKIES) as Climate[])[0] as Climate;

const blockAt = (key: string, x: number): SentBlock => ({
  key,
  atoms: [
    [
      "wall",
      0,
      {
        line: [
          [x + 1, 0, 0],
          [x, 0, 0],
          [x - 1, 0, 0],
        ],
        start: 0,
        first: 0,
        last: 2,
        outer: null,
        skins: null,
      },
      { look: LOOK, height: 3, trim: null, barrier: null },
    ],
    ["strut", 0, [x, 0, 0], [x, 2, 0], 0.1, [1, 1, 1]],
  ],
  shared: [],
  lamps: [[x, 3, 0, 1, 1, 1, 1]],
  lights: [[0]],
  ambient: [0.2, 0.2, 0.2],
  changing: [],
});

const backdrop: SentBackdrop = {
  key: "hills",
  climate: CLIMATE,
  atoms: [
    [
      "land",
      {
        left: -2,
        back: -2,
        columns: 5,
        cell: 10,
        heights: Array(25).fill(-1),
        colors: Array(25).fill(0x447722),
        hidden: [5],
        isSolid: true,
      },
      LOOK,
    ],
  ],
  crowds: [[FAR, [40, 0, 40, 0, 1, 1, 1, 1, 50, 0, 40, 1, 1, 1, 1, 1], 2]],
};

const setup = () => {
  const game = new GameScene(new NullEngine());
  return { game, world: createGameWorld(game) };
};

const shownIn = (game: GameScene, name: string) =>
  game.meshes.filter((mesh) => mesh.name === name && mesh.isEnabled()).length;

test("an atom is built where it is told, and it can be touched there", () => {
  const { meshes, solid } = buildBlock(blockAt("one", 20));
  assert.ok(meshes.length > 0 && solid.triangles.length > 0);
  meshes.forEach(({ positions, colors, uvs, indices }) => {
    assert.equal(positions.length / 3, colors.length / 4);
    assert.equal(positions.length / 3, uvs.length / 2);
    assert.ok(indices.every((index) => index < positions.length / 3));
    assert.ok(positions.every((value, index) => index % 3 !== 0 || Math.abs(value - 20) < 3));
  });
  const { world } = setup();
  world.addBlock(buildBlock(blockAt("one", 20)));
  world.show({ sides: [{ blocks: ["one"], backdrop: null }], marks: [], closed: [] });
  assert.ok(world.near([19, 0, -1], [21, 1, 1]).length > 0);
  assert.equal(world.near([-1, 0, -1], [1, 1, 1]).length, 0);
});

test("only the side where the player is can be seen, with its sky", () => {
  const { game, world } = setup();
  world.addBlock(buildBlock(blockAt("in", 0)));
  world.addBlock(buildBlock(blockAt("out", 60)));
  world.addBackdrop(buildSentBackdrop(backdrop));
  world.look([0, 1, 0]);
  world.show({
    sides: [
      { blocks: ["in"], backdrop: null },
      { blocks: ["out"], backdrop: "hills" },
    ],
    marks: [
      [0, 0, 0, 0],
      [60, 0, 0, 1],
    ],
    closed: [[[-1, 0, 5], [1, 0, 5], 3]],
  });
  const inside = shownIn(game, "block");
  assert.ok(inside > 0 && shownIn(game, "outdoors") === 0 && game.fogDensity === 0);
  assert.ok(!game.getMeshByName(`${FAR}-${CLIMATE}`)?.isEnabled());
  world.look([55, 1, 0]);
  assert.ok(shownIn(game, "outdoors") > 0 && game.fogDensity > 0);
  assert.ok(game.getMeshByName(`${FAR}-${CLIMATE}`)?.isEnabled());
  assert.ok(world.near([-0.5, 1, 4.9], [0.5, 2, 5.1]).length >= 2);
  world.look([1, 1, 0]);
  assert.deepEqual([shownIn(game, "block"), shownIn(game, "outdoors")], [inside, 0]);
});

test("what is not kept leaves nothing behind, except what is being shown", () => {
  const { game, world } = setup();
  world.addBlock(buildBlock(blockAt("one", 0)));
  const count = game.meshes.length;
  world.addBlock(buildBlock(blockAt("two", 30)));
  world.addBlock(buildBlock(blockAt("two", 30)));
  world.show({ sides: [{ blocks: ["one"], backdrop: null }], marks: [], closed: [] });
  world.keep(new Set());
  assert.ok(world.has("one") && !world.has("two"));
  assert.equal(game.meshes.length, count);
  world.dispose();
  assert.equal(game.meshes.length, 0);
});

test("what surrounds a place can only be touched from the side that shows it", () => {
  const { world } = setup();
  world.addBlock(buildBlock(blockAt("in", 0)));
  world.addBlock(buildBlock(blockAt("out", 60)));
  world.addBackdrop(buildSentBackdrop(backdrop));
  const ground = () => world.near([14, -2, 14], [15, 0, 15]).length;
  world.look([0, 1, 0]);
  world.show({
    sides: [
      { blocks: ["in"], backdrop: null },
      { blocks: ["out"], backdrop: "hills" },
    ],
    marks: [
      [0, 0, 0, 0],
      [60, 0, 0, 1],
    ],
    closed: [],
  });
  assert.equal(ground(), 0);
  world.look([55, 1, 0]);
  assert.ok(ground() > 0);
});
