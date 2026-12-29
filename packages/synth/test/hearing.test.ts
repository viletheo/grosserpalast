import assert from "node:assert/strict";
import { test } from "node:test";
import { areasIn, runsOf } from "@rabbithxle/shared/scene/sound/rules/spread";
import type { Echo, SentHearing } from "@rabbithxle/shared/scene/sound/types/hearing";
import { createHearing } from "../src/factories/hearing.js";
import { impulseOf } from "../src/rules/echo.js";

const RATE = 24_000;
const ECHO: Echo = { long: [1, 0.6], gain: 0.5, bounces: [[0.012, 0.2]] };

const energyOf = (own: Float32Array, from: number, to: number): number =>
  own.slice(Math.round(from * RATE), Math.round(to * RATE)).reduce((sum, value) => sum + value * value, 0);

test("the runs give back the same areas", () => {
  const areas = [-1, -1, 3, 3, 3, 0, 1];
  const spread = { low: [0, 0, 0], counts: [7, 1, 1], apart: 1, runs: runsOf(areas) } as const;
  assert.deepEqual([...areasIn(spread)], areas);
});

test("an echo falls sixty decibels in the time it says and has the strength it says", () => {
  const [left, right] = impulseOf({ ...ECHO, long: [1, 1], bounces: [] }, RATE);
  assert.ok(Math.abs(energyOf(left, 0, 1) - 0.25) < 0.01);
  assert.ok(Math.abs(energyOf(right, 0, 1) - 0.25) < 0.01);
  const fall = 10 * Math.log10(energyOf(left, 0.1, 0.2) / energyOf(left, 0.6, 0.7));
  assert.ok(Math.abs(fall - 30) < 2, `${fall}`);
});

test("deep sounds come back as strong as the echo says, not stronger", () => {
  const [left] = impulseOf({ ...ECHO, long: [1, 0.4], bounces: [] }, RATE);
  const heardAt = (hertz: number): number => {
    let [cosine, sine] = [0, 0];
    left.forEach((value, index) => {
      cosine += value * Math.cos((2 * Math.PI * hertz * index) / RATE);
      sine += value * Math.sin((2 * Math.PI * hertz * index) / RATE);
    });
    return cosine ** 2 + sine ** 2;
  };
  const mean = (from: number, count: number): number =>
    Math.sqrt(Array.from({ length: count }, (_, step) => heardAt(from + step * 7)).reduce((a, b) => a + b) / count);
  const [deep, sharp] = [mean(100, 60), mean(5000, 60)];
  assert.ok(Math.abs(deep / ECHO.gain - 1) < 0.25, `${deep}`);
  assert.ok(sharp < deep * 0.8, `${sharp}`);
});

test("the two ears never hear the same echo", () => {
  const [left, right] = impulseOf(ECHO, RATE);
  const shared = left.reduce((sum, value, index) => sum + value * (right[index] ?? 0), 0);
  assert.ok(Math.abs(shared) < 0.25 * Math.sqrt(energyOf(left, 0, 1) * energyOf(right, 0, 1)));
});

test("each place is sent once and remembered", () => {
  const hearing = createHearing();
  const spread = { low: [0, 0, 0], counts: [2, 1, 1], apart: 1, runs: [0, 1, 1, 1] } as const;
  const first: SentHearing = {
    place: "yard",
    from: 0,
    spread,
    heard: {
      echo: ECHO,
      corners: [[1, 0, 0]],
      ways: [[1, 1, 18_000, -1, 0], [0.4, 0.6, 900, 0, 3]],
      to: [0, 1],
    },
  };
  hearing.hear(first);
  assert.equal(hearing.passageTo([0.5, 0.5, 0.5])?.gain, 1);
  assert.deepEqual(hearing.passageTo([1.5, 0.5, 0.5]), { gain: 0.4, echoes: 0.6, tone: 900, by: [1, 0, 0], beyond: 3 });
  assert.equal(hearing.passageTo([9, 9, 9]), undefined);
  hearing.hear({ place: "", from: -1 });
  assert.equal(hearing.echo(), undefined);
  hearing.hear({ place: "yard", from: 0 });
  assert.equal(hearing.echo(), ECHO);
});
