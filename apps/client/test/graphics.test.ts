import assert from "node:assert/strict";
import { test } from "node:test";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { Scene } from "@babylonjs/core/scene.js";
import type { SentGraphic } from "@rabbithxle/shared/scene/physical/types/graphic";
import { createShownScene } from "../src/domain/factories/shown-scene.js";
import { createGraphics } from "../src/presentation/views/graphics.js";

const ball: SentGraphic = {
  id: 7,
  shape: {
    kind: "polyhedron",
    points: [
      [1, 1, 1],
      [1, -1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
    ],
    faces: [
      [0, 1, 2],
      [0, 3, 1],
      [0, 2, 3],
      [1, 3, 2],
    ],
  },
  scale: [0.6, 0.6, 0.6],
  color: "#e4572e",
  motion: [
    { at: 10_000, position: [0, 1, 0], arrives: [2, 5, 0], leaves: [2, 5, 0], turn: [0, 0, 0, 1] },
    { at: 12_000, position: [4, 1, 0], arrives: [2, -5, 0], leaves: [-2, 0, 0], turn: [0, Math.SQRT1_2, 0, Math.SQRT1_2] },
    { at: 13_000, position: [2, 1, 0], arrives: [-2, 0, 0], leaves: [-2, 0, 0], turn: [0, 1, 0, 0] },
  ],
};

const mark: SentGraphic = { ...ball, id: 8, motion: [{ at: 0, position: [4.3, 1, 0], arrives: [0, 0, 0], leaves: [0, 0, 0], turn: [0, 0, 0, 1] }] };

const setup = () => {
  const game = new Scene(new NullEngine());
  const clock = { time: 500 };
  const paint = new StandardMaterial("paint", game);
  return { game, clock, graphics: createGraphics(game, () => clock.time, () => paint, createShownScene()) };
};

test("a thing bends while its bend lasts, and then it is as it was", () => {
  const { game, clock, graphics } = setup();
  const bend = { at: 10_600, long: 400, way: "there", axis: [0, 1, 0], along: 0.7, across: 1.2, pivot: [0, -1, 0], shift: [0, 0, 0] } as const;
  graphics.change({ at: 10_500, changed: { graphic: [{ ...ball, bends: [bend] }] }, gone: [] });
  const tallAt = (moment: number) => {
    clock.time = 500 + moment - 10_500;
    graphics.update();
    const node = game.getTransformNodeByName("graphic-7");
    const [mesh] = node?.getChildMeshes() ?? [];
    assert.ok(node && mesh);
    game.incrementRenderId();
    mesh.computeWorldMatrix();
    const [own, above] = [[...mesh.getWorldMatrix().m], [...node.getWorldMatrix().m]];
    own.forEach((part, index) => assert.ok(Math.abs(part - (above[index] ?? NaN)) < 1e-6));
    return node.getWorldMatrix().m[5] ?? NaN;
  };
  assert.equal(tallAt(10_550), 1);
  assert.ok(Math.abs(tallAt(10_648) - 0.7) < 0.01);
  graphics.change({ at: 10_660, changed: { graphic: [{ id: 7, motion: ball.motion }] }, gone: [] });
  assert.ok(tallAt(10_670) < 0.9);
  assert.ok(Math.abs(tallAt(11_100) - 1) < 1e-6);
});

test("what is soft gets longer the way it goes, and what is not keeps its shape", () => {
  const { game, clock, graphics } = setup();
  graphics.change({ at: 10_500, changed: { graphic: [{ ...ball, soft: 1 }, { ...ball, id: 9 }] }, gone: [] });
  clock.time = 600;
  graphics.update();
  const longestOf = (id: number) => {
    const { m } = game.getTransformNodeByName(`graphic-${id}`)?.computeWorldMatrix() ?? { m: [] };
    return Math.max(...[0, 4, 8].map((at) => Math.hypot(m[at] ?? 0, m[at + 1] ?? 0, m[at + 2] ?? 0)));
  };
  assert.ok(longestOf(7) > 1.01, `${longestOf(7)}`);
  assert.ok(Math.abs(longestOf(9) - 1) < 1e-6);
});

test("a thing is where its trajectory says at each moment, also if some are skipped", () => {
  const { game, clock, graphics } = setup();
  graphics.change({ at: 10_500, changed: { graphic: [ball, mark] }, gone: [] });
  const placeAt = (later: number) => {
    clock.time = 500 + later;
    graphics.update();
    return game.getTransformNodeByName("graphic-7")?.position.x ?? NaN;
  };
  const near = (one: number, other: number) => assert.ok(Math.abs(one - other) < 1e-6, `${one}`);
  near(placeAt(0), 1);
  near(game.getTransformNodeByName("graphic-7")?.position.y ?? NaN, 1 + 5 * 0.5 - (5 * 0.5 ** 2) / 2);
  near(placeAt(1500), 4);
  near(placeAt(2000), 3);
  near(placeAt(500), 2);
  near(placeAt(9000), 2);
  near(game.getTransformNodeByName("graphic-8")?.position.x ?? NaN, 4.3);
});

test("a thing turns at the pace of its trajectory, and new points are added to the known ones", () => {
  const { game, clock, graphics } = setup();
  graphics.change({ at: 10_500, changed: { graphic: [ball] }, gone: [] });
  const angleAt = (later: number) => {
    clock.time = 500 + later;
    graphics.update();
    const { y = 0, w = 1 } = game.getTransformNodeByName("graphic-7")?.rotationQuaternion ?? {};
    return 2 * Math.atan2(y, w);
  };
  const near = (one: number, other: number) => assert.ok(Math.abs(one - other) < 1e-6, `${one}`);
  near(angleAt(500), Math.PI / 4);
  const last = ball.motion?.[2];
  assert.ok(last);
  graphics.change({
    at: 11_000,
    changed: {
      graphic: [{ id: 7, motion: [last, { ...last, at: 14_000, turn: [0, 0, 0, 1] }] }],
    },
    gone: [],
  });
  near(angleAt(500), Math.PI / 4);
  near(angleAt(2000), (Math.PI * 3) / 4);
  near(Math.abs(angleAt(3000)), Math.PI / 2);
});

test("what is still stays where it is until its new trajectory begins", () => {
  const { game, clock, graphics } = setup();
  graphics.change({ at: 10_500, changed: { graphic: [mark] }, gone: [] });
  const [first] = mark.motion ?? [];
  assert.ok(first);
  const leaving = { ...first, at: 10_700, arrives: [0, 6, 0], leaves: [0, 6, 0] } as const;
  const next = { ...first, at: 11_700, position: [4.3, 7, 0], arrives: [0, 6, 0] } as const;
  graphics.change({ at: 10_500, changed: { graphic: [{ id: 8, motion: [leaving, next] }] }, gone: [] });
  const heightAt = (moment: number) => {
    clock.time = 500 + moment - 10_500;
    graphics.update();
    return game.getTransformNodeByName("graphic-8")?.position.y ?? NaN;
  };
  [10_500, 10_550, 10_650, 10_699].forEach((moment) => assert.equal(heightAt(moment), 1));
  assert.ok(heightAt(10_750) > 1.2);
});

test("a late message does not move the clock back, and the thing goes on without a jump", () => {
  const { game, clock, graphics } = setup();
  graphics.change({ at: 10_500, changed: { graphic: [ball] }, gone: [] });
  const mesh = game.getTransformNodeByName("graphic-7");
  clock.time = 1600;
  graphics.update();
  const before = mesh?.position.x;
  graphics.change({ at: 11_400, changed: { graphic: [ball] }, gone: [] });
  assert.equal(game.getTransformNodeByName("graphic-7"), mesh);
  assert.equal(mesh?.position.x, before);
});

test("nothing is seen until the place is, and what is no longer sent disappears", () => {
  const { game, graphics } = setup();
  graphics.change({ at: 0, changed: { graphic: [ball, mark] }, gone: [] });
  assert.equal(game.getTransformNodeByName("graphic-7")?.isEnabled(), false);
  graphics.reveal();
  assert.equal(game.getTransformNodeByName("graphic-7")?.isEnabled(), true);
  graphics.change({ at: 0, changed: { graphic: [] }, gone: [8] });
  assert.deepEqual(game.meshes.map(({ name }) => name), ["graphic-7-paint"]);
  graphics.clear();
  assert.equal(game.meshes.length, 0);
  assert.equal(game.getTransformNodeByName("graphic-7"), null);
});

test("the parts of a thing turn by themselves, and carry the ones below them", () => {
  const { game, clock, graphics } = setup();
  const still = { arrives: [0, 0, 0], leaves: [0, 0, 0], turn: [0, 0, 0, 1] } as const;
  graphics.change({
    at: 0,
    changed: {
      graphic: [
        { id: 9, turns: true, motion: [{ at: 0, position: [5, 0, 0], ...still }] },
        {
          id: 10,
          parent: 9,
          position: [1, 0, 0],
          turns: true,
          turning: {
            axis: "y",
            keys: [
              { at: 0, angle: 0, arrives: 1, leaves: 1 },
              { at: 10_000, angle: 10, arrives: 1, leaves: 1 },
            ],
          },
        },
        {
          id: 11,
          parent: 10,
          position: [0, 0, 2],
          turns: true,
          turning: { axis: "x", keys: [{ at: 0, angle: 3, arrives: 0, leaves: 0 }] },
        },
      ],
    },
    gone: [],
  });
  clock.time = 500 + 2500;
  graphics.update();
  const [arm, wheel] = ["graphic-9-10", "graphic-9-11"].map((name) => game.getTransformNodeByName(name));
  const place = wheel?.getAbsolutePosition();
  assert.ok(arm?.rotationQuaternion && wheel?.rotationQuaternion && place);
  const near = (one: number, other: number) => assert.ok(Math.abs(one - other) < 1e-5, `${one}`);
  near(2 * Math.atan2(arm.rotationQuaternion.y, arm.rotationQuaternion.w), 2.5);
  near(place.x, 6 + Math.sin(2.5) * 2);
  near(place.z, Math.cos(2.5) * 2);
  near(2 * Math.atan2(wheel.rotationQuaternion.x, wheel.rotationQuaternion.w), 3);
});

test("the parts that do not turn are joined, one mesh for each material", () => {
  const { game, graphics } = setup();
  const box = { kind: "box" } as const;
  const still = { arrives: [0, 0, 0], leaves: [0, 0, 0], turn: [0, 0, 0, 1] } as const;
  graphics.change({
    at: 0,
    changed: {
      graphic: [
        { id: 4, motion: [{ at: 0, position: [0, 0, 0], ...still }] },
        { id: 5, parent: 4, position: [1, 0, 0], shape: box, material: "metal" },
        { id: 6, parent: 5, position: [2, 0, 0], shape: box, material: "metal" },
        { id: 7, parent: 5, position: [0, 5, 0], turns: true, shape: box, material: "rubber" },
      ],
    },
    gone: [],
  });
  assert.deepEqual(game.meshes.map(({ name }) => name).sort(), ["graphic-4-7-rubber", "graphic-4-metal"]);
  const metal = game.getMeshByName("graphic-4-metal")?.getBoundingInfo().boundingBox;
  assert.deepEqual([metal?.minimum.x, metal?.maximum.x], [0.5, 3.5]);
  const part = game.getTransformNodeByName("graphic-4-7");
  assert.deepEqual(part?.position.asArray(), [1, 5, 0]);
});

test("what has no motion is not drawn until it has one, and what loses it disappears", () => {
  const { game, graphics } = setup();
  const { motion = [], ...still } = ball;
  graphics.change({ at: 0, changed: { graphic: [still] }, gone: [] });
  assert.equal(game.meshes.length, 0);
  graphics.change({ at: 0, changed: { graphic: [{ id: 7, motion }] }, gone: [] });
  assert.equal(game.meshes.length, 1);
  graphics.change({ at: 0, changed: { graphic: [{ id: 7, motion: [] }] }, gone: [] });
  assert.equal(game.meshes.length, 0);
});
