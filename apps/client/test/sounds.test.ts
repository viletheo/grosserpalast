import assert from "node:assert/strict";
import { test } from "node:test";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js";
import { Scene } from "@babylonjs/core/scene.js";
import { GRAPHIC } from "@rabbithxle/shared/scene/physical/constants/graphic";
import type { Graphic } from "@rabbithxle/shared/scene/physical/types/graphic";
import type { Hum, Voice } from "@rabbithxle/shared/scene/sound/types/voice";
import type { Synth } from "@rabbithxle/synth/types/synth";
import { createSounds } from "../src/presentation/views/sounds.js";

const setup = () => {
  const [played, cancelled, hums]: [Voice[], Voice[], Hum[]] = [[], [], []];
  const seconds = new Map<Voice, number>();
  const clock = { moment: 10_000, state: "running" };
  const synth: Synth = {
    emit: () => ({
      strike(voice, at) {
        played.push(voice);
        seconds.set(voice, at);
        return () => void cancelled.push(voice);
      },
      hum: (keys) => void hums.push(keys),
      move: () => undefined,
      isQuiet: () => true,
      end: () => undefined,
    }),
    listen: () => undefined,
  };
  const context = {
    get state() {
      return clock.state;
    },
    get currentTime() {
      return clock.moment / 1000 - 7;
    },
    outputLatency: 0,
    baseLatency: 0,
  } as unknown as AudioContext;
  const graphics = new Map<number, Graphic>();
  const sounds = createSounds(context, synth, { graphics }, new Scene(new NullEngine()), () => clock.moment);
  return { played, cancelled, hums, seconds, clock, graphics, sounds };
};

const voiceAt = (at: number, take = 1): Voice => ({
  at,
  sound: 5,
  take,
  gain: 0.5,
  pace: 1,
  tone: 1000,
  ring: 1,
  colors: [],
});

test("a hit that is foreseen is prepared once, for its exact moment", () => {
  const { played, seconds, clock, graphics, sounds } = setup();
  const voice = voiceAt(10_400);
  graphics.set(1, { ...GRAPHIC, voices: [voice] });
  sounds.update();
  clock.moment += 16;
  graphics.set(1, { ...GRAPHIC, voices: [voiceAt(10_400), voiceAt(10_900)] });
  sounds.update();
  assert.deepEqual(played.map(({ at }) => at), [10_400, 10_900]);
  assert.ok(Math.abs((seconds.get(voice) ?? 0) - (10.4 - 7)) < 1e-6);
});

test("if it will not happen after all, it is not heard", () => {
  const { cancelled, graphics, sounds } = setup();
  graphics.set(1, { ...GRAPHIC, voices: [voiceAt(10_400)] });
  sounds.update();
  graphics.set(1, { ...GRAPHIC, voices: [voiceAt(10_700)] });
  sounds.update();
  assert.deepEqual(cancelled.map(({ at }) => at), [10_400]);
});

test("what was shown in advance is not heard again when the truth arrives", () => {
  const { played, cancelled, clock, graphics, sounds } = setup();
  graphics.set(1, { ...GRAPHIC, voices: [voiceAt(10_010, 1)] });
  sounds.update();
  clock.moment += 60;
  graphics.set(1, { ...GRAPHIC, voices: [voiceAt(10_012, 3)] });
  sounds.update();
  assert.deepEqual([played.length, cancelled.length], [1, 0]);
});

test("what has already passed is not heard, and what goes away falls silent", () => {
  const { played, cancelled, hums, graphics, sounds } = setup();
  const key = { at: 11_000, way: "roll", sound: 5, other: 6, gain: 0.1, pace: 1, tone: 500 } as const;
  graphics.set(1, { ...GRAPHIC, voices: [voiceAt(8000), voiceAt(10_800)], hum: [{ ...key, at: 9900 }, key] });
  sounds.update();
  assert.deepEqual(played.map(({ at }) => at), [10_800]);
  graphics.delete(1);
  sounds.update();
  assert.deepEqual([cancelled.length, hums.map((own) => own.length)], [1, [2, 0]]);
});

test("nothing is prepared until the page may sound", () => {
  const { played, clock, graphics, sounds } = setup();
  clock.state = "suspended";
  graphics.set(1, { ...GRAPHIC, voices: [voiceAt(10_400)] });
  sounds.update();
  assert.equal(played.length, 0);
  clock.state = "running";
  sounds.update();
  assert.equal(played.length, 1);
});
