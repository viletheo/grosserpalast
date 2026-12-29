import assert from "node:assert/strict";
import { test } from "node:test";
import { cellOrder, clumpsOf, FAR, isFarFrom, isWithin, packed, reachOf } from "@rabbithxle/shared/scene/physical/rules/clumps";
import { plantFaces } from "@rabbithxle/shared/scene/physical/rules/foliage";
import { meshesOf } from "@rabbithxle/shared/scene/physical/rules/mesh";
import type { Planted } from "@rabbithxle/shared/scene/physical/rules/plants";
import { randomAt } from "@rabbithxle/shared/scene/physical/rules/random";
import type { Plant, PlantName } from "@rabbithxle/shared/scene/physical/types/plant";

const LEAF = { part: "foliage", color: [0.3, 0.5, 0.2], scale: 1 } as const;
const BARK = { part: "bark", color: [0.4, 0.3, 0.2], scale: 1 } as const;

const plantOf = (name: PlantName): Plant => ({ name, variant: 0, fine: true, leaf: LEAF, bark: BARK });

const planted: Planted[] = Array.from({ length: 160 }, (_, index) => ({
  plant: plantOf("tree"),
  foot: [randomAt(index, 1) * 60 - 30, randomAt(index, 2) * 2, randomAt(index, 3) * 60 - 30],
  turn: randomAt(index, 4) * 6,
  size: 0.8 + randomAt(index, 5) * 0.5,
  seed: index,
}));

const crowdOf = () => {
  const matrices = new Float32Array(planted.length * 16);
  [...planted]
    .sort((first, second) => cellOrder(first.foot, second.foot))
    .forEach(({ foot: [x, y, z], size }, index) => matrices.set([size, 0, 0, 0, 0, size, 0, 0, 0, 0, size, 0, x, y, z, 1], index * 16));
  return { plant: plantOf("tree"), matrices, tints: new Float32Array(planted.length * 3), lights: new Float32Array(planted.length * 3) };
};

test("every plant is in one clump, and the clump holds it whole", () => {
  const reach = 7;
  const crowd = crowdOf();
  const clumps = clumpsOf(crowd, reach);
  assert.equal(clumps.reduce((sum, { count }) => sum + count, 0), planted.length);
  assert.ok(clumps.length < planted.length);
  clumps.forEach(({ from, count, center: [x, y, z], radius }) =>
    Array.from({ length: count }, (_, index) => (from + index) * 16).forEach((at) => {
      const size = crowd.matrices[at] ?? 0;
      const away = Math.hypot((crowd.matrices[at + 12] ?? 0) - x, (crowd.matrices[at + 13] ?? 0) - y, (crowd.matrices[at + 14] ?? 0) - z);
      assert.ok(away + reach * size <= radius + 1e-3);
    }),
  );
  assert.deepEqual([...packed(clumps, "matrices", 16)], [...crowd.matrices]);
});

test("a clump is only left out when it is wholly behind a side", () => {
  const [clump] = clumpsOf(crowdOf(), 7);
  assert.ok(clump);
  const [x] = clump.center;
  assert.equal(isWithin([[1, 0, 0, -x - clump.radius + 0.1]], clump), true);
  assert.equal(isWithin([[1, 0, 0, -x - clump.radius - 0.1]], clump), false);
  assert.equal(isWithin([[1, 0, 0, -x - clump.radius - 0.1]], clump, 1), true);
});

test("a clump does not flicker between near and far", () => {
  const [clump] = clumpsOf(crowdOf(), 7);
  assert.ok(clump);
  const [x, y, z] = clump.center;
  const at = (away: number, wasFar: boolean) => isFarFrom([x + away, y, z], clump, wasFar);
  assert.equal(at(FAR.tree + 1, false), true);
  assert.equal(at(FAR.tree - 1, true), true);
  assert.equal(at(FAR.tree - 1, false), false);
  assert.equal(at(FAR.tree - 6, true), false);
});

test("a far plant is lighter and keeps the size of the near one", () => {
  (Object.keys(FAR) as PlantName[]).forEach((name) => {
    const [near, far] = [false, true].map((isFar) => meshesOf(plantFaces(plantOf(name), isFar)));
    const triangles = (own: typeof near) => (own ?? []).reduce((sum, { indices }) => sum + indices.length / 3, 0);
    const reach = (own: typeof near) => Math.max(...(own ?? []).map(({ positions }) => reachOf(positions)));
    assert.ok(triangles(far) <= triangles(near), name);
    assert.ok(Math.abs(reach(far) - reach(near)) < reach(near) * 0.16, `${name} ${reach(near)} ${reach(far)}`);
  });
});
