import type { Echo } from "@rabbithxle/shared/scene/sound/types/hearing";
import { ECHO } from "../constants/synth.js";
import { createRandom } from "./random.js";

export type Impulse = readonly [left: Float32Array, right: Float32Array];

const fallOf = (long: number, rate: number): number => 10 ** (-3 / (long * rate));

const tailOf = ({ long: [low, high], gain }: Echo, rate: number, seed: number): Float32Array => {
  const random = createRandom(seed);
  const length = Math.ceil(Math.min(ECHO.longest, Math.max(low, high)) * rate);
  const [lowFall, highFall] = [fallOf(low, rate), fallOf(high, rate)];
  const mix = 1 - Math.exp((-2 * Math.PI * ECHO.split) / rate);
  const opens = ECHO.opens * rate;
  const own = new Float32Array(length);
  let [deep, lowLevel, highLevel, energy] = [0, 1, 1, 0];
  for (let index = 0; index < length; index += 1) {
    const noise = random() * 2 - 1;
    deep += (noise - deep) * mix;
    const opened = Math.min(1, index / opens);
    own[index] = (deep * lowLevel + (noise - deep) * highLevel) * opened;
    energy += (lowLevel * opened) ** 2 * ECHO.spread;
    lowLevel *= lowFall;
    highLevel *= highFall;
  }
  const level = gain / Math.sqrt(energy || 1);
  return own.map((value) => value * level);
};

export const impulseOf = (echo: Echo, rate: number): Impulse => {
  const random = createRandom(Math.round(echo.long[0] * 1000 + echo.gain * 100_000));
  const sides = [tailOf(echo, rate, 11), tailOf(echo, rate, 47)] as const;
  echo.bounces.forEach(([late, gain]) => {
    const side = random();
    const at = Math.round(late * rate);
    const smear = Math.round(ECHO.smear * rate);
    sides.forEach((own, index) => {
      const share = Math.sqrt(index === 0 ? 1 - side : side) * gain;
      for (let part = 0; part < smear && at + part < own.length; part += 1) {
        const shape = Math.sin((Math.PI * (part + 0.5)) / smear) * (2 / smear);
        own[at + part] = (own[at + part] ?? 0) + shape * share;
      }
    });
  });
  return sides;
};

export const nameOfEcho = ({ long, gain, bounces }: Echo): string =>
  [...long, gain, ...bounces.flat()].join();
