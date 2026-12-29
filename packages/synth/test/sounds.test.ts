import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { SETS, SOUNDS } from "../src/catalogs/sounds.js";
import { fileOf } from "../src/rules/sound-set.js";
import { textureOf } from "../src/rules/texture.js";
import { humAt, isSameVoice, nameOf } from "../src/rules/voice.js";

const SET_IDS = {
  "sets/boards": 3_528_697_344,
  "sets/cloth": 2_633_448_307,
  "sets/lacquer": 4_176_935_502,
  "sets/leatherBall": 485_846_671,
  "sets/plaster": 4_283_074_252,
  "sets/timber": 54_020_402,
};

const ASSETS = fileURLToPath(new URL("../assets/", import.meta.url));

test("every take has its file, and every file belongs to the set of a body", () => {
  const wanted = SOUNDS.list().flatMap(({ path, entry }) =>
    Array.from({ length: entry.takes }, (_, take) => `${fileOf(path, take)}.flac`),
  );
  const found = readdirSync(ASSETS, { withFileTypes: true })
    .filter((own) => own.isDirectory())
    .flatMap(({ name }) => readdirSync(ASSETS + name).map((file) => `${name}/${file}`));
  assert.deepEqual(found.sort(), wanted.sort());
});

test("sets and sounds are identified by their place, always with the same number", () => {
  const idsOf = (all: readonly { path: string; id: number }[]) =>
    Object.fromEntries(all.map(({ path, id }) => [path, id]));
  assert.deepEqual(idsOf(SETS.list()), SET_IDS);
  assert.equal(SOUNDS.list().find(({ path }) => path === "boards/struck")?.id, 203_292_429);
  assert.equal(SOUNDS.list().find(({ path }) => path === "leatherBall/struck")?.id, 2_328_701_324);
});

const RATE = 16_000;

const knock = (hertz: number, long = 0.1): Float32Array =>
  Float32Array.from({ length: RATE * long }, (_, index) => {
    const seconds = index / RATE;
    return Math.sin(2 * Math.PI * hertz * seconds) * Math.exp(-seconds * 40);
  });

const roughnessOf = (own: Float32Array): number => {
  const mean = (power: number) => own.reduce((sum, value) => sum + value ** power, 0) / own.length;
  return mean(4) / mean(2) ** 2;
};

test("what rolls and what rubs are smooth: they never crackle", () => {
  (["roll", "rub"] as const).forEach((way) => {
    const own = textureOf(way, knock(150), knock(400), RATE);
    assert.ok(roughnessOf(own) < 4.5, `${way} has peaks of ${roughnessOf(own)}`);
    const step = Math.abs((own[0] ?? 0) - (own.at(-1) ?? 0));
    const steps = own.slice(1).map((value, index) => Math.abs(value - (own[index] ?? 0)));
    assert.ok(step <= Math.max(...steps), "it does not end as it begins");
  });
});

test("a texture comes from both bodies, and it is always the same for them", () => {
  const [one, other] = [knock(150), knock(400)];
  const own = textureOf("roll", one, other, RATE, 7);
  assert.deepEqual(own, textureOf("roll", one, other, RATE, 7));
  assert.notDeepEqual(own, textureOf("roll", one, knock(900), RATE, 7));
});

const timed = { gain: 0.5, pace: 1, tone: 1000 };

test("a voice is the same one if it is the same sound at the same moment, whatever its take", () => {
  const own = { ...timed, at: 1000, sound: 4, take: 1.2, ring: 1, colors: [] };
  assert.ok(isSameVoice(own, { ...own, take: 3, at: 1012 }));
  assert.ok(!isSameVoice(own, { ...own, at: 1100 }));
  assert.ok(!isSameVoice(own, { ...own, sound: 5 }));
});

test("a hum goes from one key to the next, and each texture only sounds in its own keys", () => {
  const wood = { ...timed, way: "roll", sound: 1, other: 2 } as const;
  const keys = [
    { ...wood, at: 0, gain: 0 },
    { ...wood, at: 100, gain: 1, tone: 2000 },
    { ...wood, other: 3, at: 200, gain: 1 },
  ];
  assert.deepEqual(humAt(keys, nameOf(wood), 50), { gain: 0.5, pace: 1, tone: 1500 });
  assert.equal(humAt(keys, nameOf(wood), 200).gain, 0);
  assert.equal(humAt(keys, nameOf({ ...wood, other: 3 }), 150).gain, 0.5);
  assert.equal(humAt(keys, nameOf(wood), -50).gain, 0);
});
