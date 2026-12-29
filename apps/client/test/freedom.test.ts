import assert from "node:assert/strict";
import { test } from "node:test";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import { createFreePlayer } from "../src/application/use-cases/free-player.js";
import { createMovePlayer } from "../src/application/use-cases/move-player.js";
import { createPlacePlayer } from "../src/application/use-cases/place-player.js";
import { PLAYER } from "../src/domain/constants/player.js";
import { createStance } from "../src/domain/factories/stance.js";
import type { Intent, Triangle } from "../src/domain/types/player.js";

const AHEAD: Intent = { side: 0, ahead: 1, turn: 0, runs: false, jumps: false };

const face = (a: Vector, b: Vector, c: Vector, d: Vector): Triangle[] => [
  [a, b, c],
  [a, c, d],
];

const floorAt = (left: number, back: number, right: number, front: number, y: number) =>
  face([left, y, back], [left, y, front], [right, y, front], [right, y, back]);

const wallsOf = (left: number, back: number, right: number, front: number, low: number, high: number) => [
  ...face([left, low, back], [left, high, back], [right, high, back], [right, low, back]),
  ...face([left, low, front], [left, high, front], [right, high, front], [right, low, front]),
  ...face([left, low, back], [left, high, back], [left, high, front], [left, low, front]),
  ...face([right, low, back], [right, high, back], [right, high, front], [right, low, front]),
];

const PIT = [
  ...floorAt(-5, -5, 5, 0, 0),
  ...floorAt(-5, 0.9, 5, 6, 0),
  ...floorAt(-5, 0, -0.45, 0.9, 0),
  ...floorAt(0.45, 0, 5, 0.9, 0),
  ...floorAt(-0.45, 0, 0.45, 0.9, -2),
  ...wallsOf(-0.45, 0, 0.45, 0.9, -2, 0),
];

const enter = (solids: readonly Triangle[], start: Vector) => {
  const stance = createStance();
  let restarts = 0;
  const place = createPlacePlayer(stance);
  const obstacles = { isEmpty: () => false, near: () => solids };
  const move = createMovePlayer(obstacles, stance);
  const free = createFreePlayer(obstacles, stance, () => (restarts += 1));
  place(start);
  const walk = (intent: Intent, seconds: number): Vector => {
    for (let tick = 0; tick < seconds * 60; tick += 1) move(intent, 1 / 60);
    return stance.current()?.body.position ?? [0, -99, 0];
  };
  return { walk, free, place, stance, restarts: () => restarts };
};

const STILL: Intent = { ...AHEAD, ahead: 0 };
const START: Vector = [0, 0.1 + PLAYER.eyes, -4];

test("a player that fell where there is no way out goes back to the nearest place that has one", () => {
  const { walk, free, restarts } = enter(PIT, START);
  assert.ok(walk(AHEAD, 2)[1] < -1.5, "it is in the pit");
  walk({ ...AHEAD, jumps: true }, 4);
  free();
  const [x, y, z] = walk(STILL, 0.5);
  assert.ok(Math.abs(x) < 0.4 && Math.abs(y) < 0.1 && z < 0 && z > -2, `it is at ${[x, y, z]}`);
  assert.equal(restarts(), 0);
});

test("nothing moves a player that does not ask for it", () => {
  const { walk } = enter(PIT, START);
  walk(AHEAD, 2);
  assert.ok(walk(AHEAD, 8)[1] < -1.5);
});

test("a player that is trapped and has not walked anywhere starts again", () => {
  const { walk, free, restarts } = enter(PIT, [0, -1.9 + PLAYER.eyes, 0.45]);
  assert.ok(walk(STILL, 0.5)[1] < -1.9);
  free();
  assert.equal(restarts(), 1);
});

test("a player that is free and has just arrived stays where it is", () => {
  const { walk, free, restarts } = enter(PIT, START);
  const before = walk(STILL, 0.5);
  free();
  assert.deepEqual(walk(STILL, 0.2), before);
  assert.equal(restarts(), 0);
});

test("the places walked are carried through a passage that shifts the player", () => {
  const { walk, stance } = enter(PIT, START);
  walk(AHEAD, 0.6);
  const before = stance.trail();
  stance.shift([100, 0, 0, 0]);
  assert.ok(before.length > 1);
  assert.deepEqual(stance.trail().map(([x]) => x > 90), before.map(() => true));
});
