import assert from "node:assert/strict";
import { test } from "node:test";
import { ratioOf, scaleOf, SHARP, SHARPNESS, sharpnessAfter } from "../src/domain/rules/sharpness.js";

const played = (seconds: number, frameAt: (softness: number) => number, busy = 2) => {
  let own = SHARP;
  let softest = 1;
  let changes = 0;
  for (let time = 0; time < seconds * 1000; ) {
    const elapsed = frameAt(own.softness);
    const next = sharpnessAfter(own, elapsed, Math.min(busy, elapsed));
    if (next.softness !== own.softness) changes += 1;
    own = next;
    softest = Math.max(softest, own.softness);
    time += elapsed;
  }
  return { softness: own.softness, softest, changes };
};

test("a card that cannot keep up gets a softer picture", () => {
  const { softness } = played(20, (own) => 40 / own ** 2);
  assert.ok(softness > 1.2 && softness <= SHARPNESS.softest);
});

test("a screen of 60 frames keeps the picture sharp", () => {
  const { softness, changes } = played(60, () => 1000 / 60);
  assert.equal(softness, 1);
  assert.ok(changes <= 8);
});

test("a busy computer is not helped by a softer picture", () => {
  assert.equal(played(30, () => 22, 20).softest, 1);
});

test("the picture is sharp again when the card can", () => {
  let hot = true;
  const frame = (own: number) => Math.max(1000 / 144, (hot ? 24 : 6) / own ** 2);
  let own = SHARP;
  for (let time = 0; time < 60000; time += frame(own.softness)) {
    hot = time < 15000;
    own = sharpnessAfter(own, frame(own.softness), 2);
  }
  assert.equal(own.softness, 1);
});

test("a screen with small pixels is drawn with all of them, within a limit", () => {
  assert.equal(scaleOf(SHARP, ratioOf(1)), 1);
  assert.equal(scaleOf(SHARP, ratioOf(1.25)), 0.8);
  assert.equal(scaleOf(SHARP, ratioOf(3)), 1 / SHARPNESS.finest);
  assert.equal(scaleOf(SHARP, ratioOf(0.8)), 1);
});

test("a card that cannot fill a fine screen ends as soft as in a plain one", () => {
  let own = SHARP;
  for (let time = 0; time < 60000; time += 40) own = sharpnessAfter(own, 40 / own.softness, 2, 2);
  assert.ok(Math.abs(scaleOf(own, 2) - SHARPNESS.softest) < 0.35, String(scaleOf(own, 2)));
});
