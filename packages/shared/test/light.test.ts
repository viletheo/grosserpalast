import assert from "node:assert/strict";
import { test } from "node:test";
import { BOUNCE } from "../src/scene/physical/constants/bounce.js";
import { SPOT } from "../src/scene/physical/constants/spot-light.js";
import { createSpotLights } from "../src/scene/physical/factories/spot-lights.js";
import { bouncedIn } from "../src/scene/physical/rules/bounce.js";
import { createScreen } from "../src/scene/physical/rules/gather.js";
import { formsOf } from "../src/scene/physical/rules/forms.js";
import { easeLight, paneTable } from "../src/scene/physical/rules/spot-light.js";
import type { SentPane } from "../src/scene/physical/types/block.js";
import type { LightSource } from "../src/scene/physical/types/spot-light.js";

const [WIDE, TALL, DEEP] = [10, 4, 12];

const blinds = [
  {
    low: [0, 0, 0],
    high: [WIDE, TALL, DEEP],
    walls: [0, 0, 0, DEEP, 0, TALL, WIDE, 0, WIDE, DEEP, 0, TALL, 0, 0, WIDE, 0, 0, TALL, 0, DEEP, WIDE, DEEP, 0, TALL],
    slabs: [0, TALL].map((level) => [level, [[0, 0, WIDE, 0, WIDE, DEEP, 0, DEEP]]] as const),
  },
] as const;

const dim = { ambient: [0.04, 0.04, 0.04], sky: [0.04, 0.04, 0.04], rim: [0.04, 0.04, 0.04], reach: 8 } as const;

const sun = { toward: [0.7, -0.5, 0.2], tint: [13, 7, 3], isOpen: false } as const;

const windowAt = (z: number): SentPane => [-0.1, 1, z, 0, 0.8, 1.4, 3, 3, 6];

const room = (count: number): LightSource => ({
  lamps: [],
  gathered: dim,
  blinds,
  panes: Array.from({ length: count }, (_, index) => windowAt(2 + index * 2)),
  sun,
});

const screen = createScreen(blinds);

test("the sun that enters comes back: a lamp where each window lands, and more light in the whole room", () => {
  const { lamps, gathered } = bouncedIn(room(3), screen);
  assert.equal(lamps.length, 3);
  lamps.forEach(({ position: [x, y, z], tint, power }) => {
    assert.ok(x > 1 && x < WIDE && y > 0 && y < TALL && z > 0 && z < DEEP, `${[x, y, z]}`);
    assert.ok(power > 0.1 && tint[0] === 1 && tint[2] < tint[1]);
  });
  assert.ok(gathered.ambient[0] > dim.ambient[0] && gathered.ambient[0] - dim.ambient[0] > gathered.ambient[2] - dim.ambient[2]);
});

test("a room with many windows is still darker than its sun, and one without sun is as it was", () => {
  const up = 0.5 / Math.hypot(...sun.toward);
  const { gathered } = bouncedIn(room(60), screen);
  assert.ok(gathered.ambient[0] - dim.ambient[0] <= 13 * up * BOUNCE.most + 1e-9);
  assert.deepEqual(bouncedIn({ ...room(0) }, screen), { lamps: [], gathered: dim });
  assert.deepEqual(bouncedIn({ ...room(3), sun: undefined }, screen), { lamps: [], gathered: dim });
  assert.deepEqual(bouncedIn({ ...room(3), sun: { ...sun, isOpen: true } }, screen), { lamps: [], gathered: dim });
});

test("a thing takes the light of its place, which is worked out once in each spot", () => {
  const lights = createSpotLights();
  const lamp = { position: [2, 2, 2], tint: [1, 1, 1], power: 1 } as const;
  lights.add("room", { ...room(2), lamps: [lamp] });
  assert.equal(lights.at([2.5, 1, 2], true), undefined);
  lights.show(new Set(["room"]));
  const [near, far] = [lights.at([2.5, 1, 2], true), lights.at([9, 1, 11], true)];
  assert.ok(near?.spot && far?.spot);
  assert.equal(near.spot.light.length, 18);
  assert.ok((near.spot.light[6] ?? 0) > (far.spot.light[6] ?? 0) * 3, "the light comes from above, near the lamp");
  assert.equal(lights.at([2.51, 1.01, 2.01], false)?.spot, near.spot);
  assert.equal(near.panes.count, 2);
  lights.renew();
  const fresh = Array.from({ length: SPOT.each + 3 }, (_, index) => lights.at([1 + index, 3.2, 6], false)?.spot);
  assert.equal(fresh.filter((own) => own !== undefined).length, SPOT.each);
  lights.remove("room");
  lights.show(new Set(["room"]));
  assert.equal(lights.at([2.5, 1, 2], true), undefined);
});

test("the light of what moves goes softly from one spot to the next", () => {
  const shown = { light: [], way: [], share: 0, panes: paneTable([]) };
  easeLight(shown, { light: [1, 1], way: [0, 0], share: 1 }, 1);
  easeLight(shown, { light: [3, 1], way: [0, 1], share: 0 }, 0.5);
  assert.deepEqual([shown.light, shown.way, shown.share], [[2, 1], [0, 0.5], 0.5]);
});

test("a round thing has no edges, and a box keeps its own", () => {
  const looks = { size: [1, 1, 1], material: "plastic", color: "#ffffff", rough: 0 } as const;
  const normalsOf = (shape: Parameters<typeof formsOf>[0]["shape"]) => {
    const all = new Map<string, Set<string>>();
    formsOf({ ...looks, shape }).forEach(({ triangles }) =>
      triangles.flat().forEach(({ point, normal }) => {
        const key = point.map((own) => own.toFixed(4)).join();
        all.set(key, (all.get(key) ?? new Set()).add(normal.map((own) => own.toFixed(2)).join()));
      }),
    );
    return [...all.values()].map(({ size }) => size);
  };
  const side = [[-0.5, 0.5], [0.5, 0.5]] as const;
  assert.ok(normalsOf({ kind: "lathe", profile: side, sides: 24 }).every((count) => count === 1));
  assert.ok(normalsOf({ kind: "box", bevel: 0 }).some((count) => count > 1));
});
