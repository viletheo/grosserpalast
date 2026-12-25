import assert from "node:assert/strict";
import { test } from "node:test";
import type { SentBlock, SentPlace } from "@rabbithxle/shared/scene/physical/types/block";
import type { GameWorld } from "@rabbithxle/shared/scene/physical/types/game-world";
import type { BuiltBlock } from "@rabbithxle/shared/scene/physical/types/mesh";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import { createUpdateScene } from "../src/application/use-cases/update-scene.js";

const blockOf = (key: string): SentBlock => ({
  key,
  atoms: [],
  shared: [],
  lamps: [],
  lights: [],
  ambient: [],
  changing: [],
});

const placeOf = (...blocks: string[]): SentPlace => ({
  sides: [{ blocks, backdrop: null }],
  marks: [],
  closed: [],
});

const setup = () => {
  const have = new Set<string>();
  const shown: SentPlace[] = [];
  const spots: Vector[] = [];
  const orders = new Map<string, () => void>();
  const world = {
    addBlock: ({ key }: BuiltBlock) => have.add(key),
    has: (key: string) => have.has(key),
    keep: (keys: ReadonlySet<string>) => have.forEach((key) => keys.has(key) || have.delete(key)),
    show: (place: SentPlace) => shown.push(place),
  } as unknown as GameWorld;
  const updates = createUpdateScene(
    world,
    {
      block: ({ key }) =>
        new Promise((resolve) => {
          orders.set(key, () => resolve({ key } as BuiltBlock));
        }),
      backdrop: () => Promise.reject(new Error("there is none")),
    },
    (position) => spots.push(position),
    () => undefined,
    assert.ifError,
  );
  const finish = async (key: string) => {
    orders.get(key)?.();
    await new Promise((resolve) => setTimeout(resolve, 0));
  };
  return { updates, have, shown, spots, orders, finish };
};

test("a place is shown when everything in it is built, and then the player arrives", async () => {
  const { updates, shown, spots, finish } = setup();
  updates.prepare({ blocks: [blockOf("a"), blockOf("b")], backdrops: [], keep: ["a", "b"] });
  updates.show(placeOf("a", "b"));
  updates.arrive([1, 2, 3]);
  await finish("a");
  assert.deepEqual([shown.length, spots.length], [0, 0]);
  await finish("b");
  assert.deepEqual([shown.length, spots], [1, [[1, 2, 3]]]);
  updates.arrive([4, 5, 6]);
  assert.equal(spots.length, 2);
});

test("what was prepared before is shown at once, and is not built twice", async () => {
  const { updates, shown, orders, have, finish } = setup();
  updates.prepare({ blocks: [blockOf("a"), blockOf("b")], backdrops: [], keep: ["a", "b"] });
  await finish("a");
  await finish("b");
  orders.clear();
  updates.prepare({ blocks: [blockOf("b")], backdrops: [], keep: ["a", "b"] });
  assert.equal(orders.size, 0);
  updates.show(placeOf("b"));
  assert.equal(shown.length, 1);
  updates.prepare({ blocks: [], backdrops: [], keep: ["b"] });
  assert.deepEqual([...have], ["b"]);
});
