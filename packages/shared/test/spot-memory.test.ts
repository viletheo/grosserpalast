import assert from "node:assert/strict";
import { test } from "node:test";
import { randomAt } from "@rabbithxle/shared/scene/physical/rules/random";
import { createSpotMemory, spotKey, wayKeyOf } from "@rabbithxle/shared/scene/physical/rules/spot-memory";

test("every spot and way keeps its own value", () => {
  const memory = createSpotMemory<number>();
  const own = new Map<string, number>();
  Array.from({ length: 9000 }, (_, index) => {
    const at = [1, 2, 3].map((axis) => Math.round((randomAt(index, axis) - 0.5) * 240)) as [number, number, number];
    const way = [4, 5, 6].map((axis) => Math.round((randomAt(index, axis) - 0.5) * 8)) as [number, number, number];
    const [spot, turn] = [spotKey(...at), wayKeyOf(...way)];
    const name = [...at, ...way].map((value) => value + 0).join(",");
    assert.equal(memory.find(spot, turn), own.get(name));
    if (own.has(name)) return;
    own.set(name, index);
    assert.equal(memory.keep(spot, turn, index), index);
  });
  assert.ok(own.size > 8000);
});
