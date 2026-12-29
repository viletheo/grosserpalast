import assert from "node:assert/strict";
import { test } from "node:test";
import { bounceInOut, bounceThereAndBack, impact, IMPACT_PACE, pushOff } from "../src/scene/space/rules/ease.js";
import { bentBy, between, isOver, stretchedBy } from "../src/scene/space/rules/bend.js";
import type { Bend } from "../src/scene/space/types/bend.js";

const shares = Array.from({ length: 1001 }, (_, index) => index / 1000);

const press: Bend = {
  at: 1000,
  long: 500,
  way: "there",
  axis: [0, 1, 0],
  along: 0.8,
  across: 1 / Math.sqrt(0.8),
  pivot: [0, -0.2, 0],
  shift: [0, 0, 0],
};

test("every curve goes a little too far, comes back, and never jumps", () => {
  assert.deepEqual([bounceInOut(0), bounceInOut(1), bounceThereAndBack(0), bounceThereAndBack(1)], [0, 1, 0, 0]);
  const [most, least] = [Math.max(...shares.map(bounceInOut)), Math.min(...shares.map(bounceInOut))];
  assert.ok(most > 1.04 && most < 1.1 && least < 0 && least > -0.05, `${least} to ${most}`);
  const back = Math.min(...shares.map(bounceThereAndBack));
  assert.ok(back < -0.1 && back > -0.3, `${back}`);
  [bounceInOut, bounceThereAndBack].forEach((curve) => {
    const paces = shares.slice(1).map((share) => (curve(share) - curve(share - 0.001)) / 0.001);
    paces.slice(1).forEach((pace, index) => {
      assert.ok(Math.abs(pace - (paces[index] ?? 0)) < 0.6, `${pace} after ${paces[index]}`);
    });
  });
});

test("an impact goes on at the speed it came with, goes a little too far back, and stops", () => {
  assert.ok(Math.abs(impact(0.0001) / 0.0001 - IMPACT_PACE) < 0.1);
  assert.deepEqual([impact(0), impact(1)], [0, 0]);
  assert.ok(Math.abs(Math.max(...shares.map(impact)) - 1) < 1e-3);
  assert.ok(Math.min(...shares.map(impact)) < -0.1 && Math.abs(impact(0.999)) < 0.01);
});

test("a push starts from nothing and leaves at its fastest", () => {
  assert.deepEqual([pushOff(-1), pushOff(0), pushOff(1), pushOff(2)], [0, 0, 1, 1]);
  assert.ok(pushOff(0.01) < 0.001 && (pushOff(1) - pushOff(0.99)) / 0.01 > 1.9);
});

test("what is pressed keeps its volume and the side that touches stays where it is", () => {
  assert.equal(bentBy([press], 999), undefined);
  assert.equal(bentBy([press], 1501), undefined);
  shares
    .map((share) => 1000 + share * 500)
    .forEach((moment) => {
      const bent = bentBy([press], moment);
      if (!bent) return;
      const [[a], [, tall], [, , c]] = bent.rows;
      assert.ok(Math.abs(a * tall * c - 1) < 0.02);
      assert.ok(Math.abs(bent.offset[1] - 0.2 * tall + 0.2) < 1e-9);
    });
});

test("what comes out of another starts in its place and goes to its own", () => {
  const bud: Bend = { ...press, way: "from", along: 1, across: 1, shift: [0, -0.4, 0] };
  assert.ok(Math.abs((bentBy([bud], 1000)?.offset[1] ?? 0) + 0.4) < 1e-9);
  assert.ok((bentBy([bud], 1310)?.offset[1] ?? 0) > 0.01);
  assert.equal(bentBy([bud], 1500), undefined);
});

test("what goes fast is longer that way and thinner in the others, and what is slow is as it was", () => {
  assert.equal(stretchedBy([0.2, 0, 0], 1), undefined);
  assert.equal(stretchedBy([5, 0, 0], 0), undefined);
  const [slow, fast] = [2, 5].map((pace) => stretchedBy([0, -pace, 0], 1)?.rows);
  assert.ok(slow && fast && slow[1][1] > 1.03 && fast[1][1] > slow[1][1] && fast[1][1] < 1.25);
  assert.ok(fast[0][0] < 1 && Math.abs(fast[0][0] * fast[1][1] * fast[2][2] - 1) < 1e-9);
});

test("what grows starts from nothing and ends in its own size, and what shrinks stays gone", () => {
  const grow: Bend = { ...press, way: "from", along: 0.001, across: 0.001, pivot: [0, 0, 0] };
  assert.ok((bentBy([grow], 900)?.rows[0][0] ?? 1) < 0.01);
  assert.ok((bentBy([grow], 1310)?.rows[0][0] ?? 0) > 1.03);
  assert.equal(bentBy([grow], 1500), undefined);
  assert.ok(isOver(grow, 1500));
  const shrink: Bend = { ...grow, way: "to" };
  assert.ok((bentBy([shrink], 9000)?.rows[0][0] ?? 1) < 0.01);
  assert.ok(!isOver(shrink, 9000));
});

test("between two shapes there is a bit of each, and nothing if none is bent", () => {
  const long = { rows: [[1, 0, 0], [0, 2, 0], [0, 0, 1]], offset: [0, 1, 0] } as const;
  assert.equal(between(undefined, undefined, 0.5), undefined);
  assert.deepEqual(between(undefined, long, 0.25), {
    rows: [[1, 0, 0], [0, 1.25, 0], [0, 0, 1]],
    offset: [0, 0.25, 0],
  });
  assert.deepEqual(between(long, undefined, 1)?.rows[1], [0, 1, 0]);
});
