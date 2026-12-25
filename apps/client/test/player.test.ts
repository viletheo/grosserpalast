import assert from "node:assert/strict";
import { test } from "node:test";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import { barriersOf } from "@rabbithxle/shared/scene/physical/rules/place";
import type { SentPlace } from "@rabbithxle/shared/scene/physical/types/block";
import { createMovePlayer } from "../src/application/use-cases/move-player.js";
import { createPlacePlayer } from "../src/application/use-cases/place-player.js";
import { PLAYER } from "../src/domain/constants/player.js";
import { createStance } from "../src/domain/factories/stance.js";
import { advance } from "../src/domain/rules/capsule.js";
import type { Body, Intent, Triangle } from "../src/domain/types/player.js";
import { ROOMS } from "./rooms.js";

const STILL: Intent = { side: 0, ahead: 0, turn: 0, runs: false, jumps: false };
const AHEAD: Intent = { ...STILL, ahead: 1 };

const inside = (name: keyof typeof ROOMS, position: Vector) => {
  const near = ROOMS[name];
  const live = (body: Body, intent: Intent, seconds: number) => {
    const states = [body];
    for (let tick = 0; tick < seconds * 60; tick += 1) {
      const last = states.at(-1) ?? body;
      states.push(advance(last, intent, near(last.position, PLAYER), 1 / 60));
    }
    return states;
  };
  const landed = live({ position, velocity: [0, 0, 0], grounded: false }, STILL, 1).at(-1);
  assert.ok(landed?.grounded);
  return { landed, live };
};

test("the player falls to the floor and stays still on it", () => {
  const { landed, live } = inside("corridor", [0, 1, 3]);
  assert.ok(Math.abs(landed.position[1]) < 0.02);
  assert.deepEqual(live(landed, STILL, 2).at(-1)?.position, landed.position);
});

test("the player walks at its speed, and faster when it runs", () => {
  const { landed, live } = inside("corridor", [0, 0.5, 1]);
  const speedOf = (intent: Intent) => {
    const states = live(landed, intent, 1);
    const [before, after] = [states.at(-11), states.at(-1)];
    return ((after?.position[2] ?? 0) - (before?.position[2] ?? 0)) * 6;
  };
  assert.ok(Math.abs(speedOf(AHEAD) - PLAYER.walk) < 0.1);
  assert.ok(Math.abs(speedOf({ ...AHEAD, runs: true }) - PLAYER.run) < 0.15);
});

test("a wall stops the player where it touches it, and it can slide along", () => {
  const { landed, live } = inside("corridor", [0, 0.5, 2]);
  const right = live(landed, { ...STILL, side: 1 }, 2).at(-1);
  assert.ok(right);
  const gap = 2 - right.position[0] - PLAYER.radius;
  assert.ok(gap > -0.01 && gap < 0.3, `the gap is ${gap}`);
  const along = live(right, { ...AHEAD, side: 1 }, 1).at(-1);
  assert.ok(along && along.position[2] > right.position[2] + 1.5);
});

test("the player climbs and goes down stairs and slopes without leaving the ground", () => {
  const climbs = [
    ["stairsUp", 8, 4],
    ["stairsDown", 8, -4],
    ["ramp", 10, 3],
  ] as const;
  climbs.forEach(([name, end, rise]) => {
    const { landed, live } = inside(name, [0, 0.5, 0.6]);
    const states = live(landed, AHEAD, 2.4);
    const near = states.find(({ position }) => position[2] > end - 0.3);
    assert.ok(near, `${name} cannot be climbed`);
    assert.ok(Math.abs(near.position[1] - rise) < 0.4);
    const until = states.slice(0, states.indexOf(near));
    assert.ok(until.every(({ grounded }) => grounded), `${name} makes the player fall`);
  });
});

test("the player walks over low obstacles and slopes, but not over high or steep ones", () => {
  const strip = (from: Vector, to: Vector): Triangle[] => {
    const corner = ([, y, z]: Vector, x: number): Vector => [x, y, z];
    const [a, b, c, d] = [corner(from, -3), corner(from, 3), corner(to, 3), corner(to, -3)];
    return [
      [a, b, c],
      [a, c, d],
    ];
  };
  const reached = (run: number, rise: number, rate: number) => {
    const ground = [
      ...strip([0, 0, -3], [0, 0, 2]),
      ...strip([0, 0, 2], [0, rise, 2 + run]),
      ...strip([0, rise, 2 + run], [0, rise, 30]),
    ];
    let body: Body = { position: [0, 0.02, 1.7], velocity: [0, 0, 0], grounded: false };
    for (let tick = 0; tick < rate * 3; tick += 1) {
      body = advance(body, tick > rate / 2 ? AHEAD : STILL, ground, 1 / rate);
    }
    return Math.abs(body.position[1] - rise) < 0.05 && body.position[2] > 2 + run;
  };
  [30, 60, 144].forEach((rate) => {
    [0.1, 0.25, 0.4, 0.5].forEach((rise) => {
      assert.ok(reached(0, rise, rate), `a step of ${rise} stops it at ${rate}`);
    });
    assert.ok(!reached(0, 0.7, rate));
    [0.5, 1, 1.2].forEach((slope) => {
      assert.ok(reached(3, slope * 3, rate), `a slope of ${slope} stops it at ${rate}`);
    });
    assert.ok(!reached(3, 6, rate));
  });
});

test("a jump rises, comes back and never crosses the ceiling", () => {
  const { landed, live } = inside("corridor", [0, 0.5, 3]);
  const [, taken] = live(landed, { ...STILL, jumps: true }, 1 / 60);
  assert.ok(taken);
  const states = live(taken, STILL, 1.5);
  const top = Math.max(...states.map(({ position }) => position[1]));
  assert.ok(top > 0.7 && top + PLAYER.height < 3);
  assert.ok(states.at(-1)?.grounded);
});

const START: Vector = [0, 0.1 + PLAYER.eyes, 6.4];

test("the player waits until the server places it, and while there is no map", () => {
  const stance = createStance();
  const waits = createMovePlayer({ isEmpty: () => true, near: () => [] }, stance);
  assert.equal(waits(AHEAD, 1), undefined);
  createPlacePlayer(stance)(START);
  assert.deepEqual(waits(AHEAD, 1), START);
});

test("if it falls out of the map, it stops and waits for the server", () => {
  const stance = createStance();
  const place = createPlacePlayer(stance);
  const falls = createMovePlayer({ isEmpty: () => false, near: () => [] }, stance);
  place(START);
  const heights = Array.from({ length: 300 }, () => falls(STILL, 1 / 60)?.[1] ?? 0);
  const lowest = Math.min(...heights);
  assert.ok(lowest - PLAYER.eyes < PLAYER.abyss && lowest > PLAYER.abyss - 3);
  assert.equal(heights.at(-1), lowest);
  place(START);
  assert.ok((falls(STILL, 1 / 60)?.[1] ?? 0) > 1);
});

test("a closed exit stops the player, and an open one lets it through", () => {
  const walk = (closed: SentPlace["closed"]) => {
    const barriers = barriersOf({ sides: [], marks: [], closed });
    let body: Body = { position: [0, 0.1, 4], velocity: [0, 0, 0], grounded: false };
    for (let tick = 0; tick < 90; tick += 1) {
      const near = [...ROOMS.corridor(body.position, PLAYER), ...barriers];
      body = advance(body, { ...AHEAD, runs: true, jumps: tick % 40 === 0 }, near, 1 / 60);
    }
    return body.position[2];
  };
  const exit: SentPlace["closed"] = [[[-2, 0, 8], [2, 0, 8], 3]];
  assert.ok(Math.abs(walk(exit) - (8 - PLAYER.radius)) < 0.05);
  assert.ok(walk([]) > 8.5);
});
