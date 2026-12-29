import type { Way } from "@rabbithxle/shared/scene/sound/types/voice";
import { LEVEL, TEXTURES } from "../constants/synth.js";
import { createRandom } from "./random.js";

type Samples = ArrayLike<number>;

export const thinned = (own: Samples, by: number): Float32Array => {
  const step = Math.max(1, Math.round(by));
  return Float32Array.from({ length: Math.floor(own.length / step) }, (_, index) => {
    let sum = 0;
    for (let part = 0; part < step; part += 1) sum += own[index * step + part] ?? 0;
    return sum / step;
  });
};

const grainOf = (way: Way, one: Samples, other: Samples, rate: number): Float32Array => {
  const { grain, low, high: top, other: share } = TEXTURES[way];
  const long = Math.round(grain * rate);
  const keeps = Math.exp((-2 * Math.PI * low) / rate);
  const softens = 1 - Math.exp((-2 * Math.PI * top) / rate);
  let [before, high, soft, softer] = [0, 0, 0, 0];
  return Float32Array.from({ length: long }, (_, index) => {
    const now = (one[index] ?? 0) + (other[index] ?? 0) * share;
    high = keeps * (high + now - before);
    before = now;
    soft += softens * (high - soft);
    softer += softens * (soft - softer);
    return softer * Math.cos((index / long) * (Math.PI / 2));
  });
};

const add = (into: Float32Array, own: Float32Array, at: number, gain: number) => {
  const start = at % into.length;
  const fits = Math.min(own.length, into.length - start);
  for (let index = 0; index < own.length; index += 1) {
    const place = index < fits ? start + index : index - fits;
    into[place] = (into[place] ?? 0) + (own[index] ?? 0) * gain;
  }
};

export const textureOf = (
  way: Way,
  one: Samples,
  other: Samples,
  rate: number,
  seed = 1,
): Float32Array => {
  const { long, grains, uneven, laps, seams, seam } = TEXTURES[way];
  const random = createRandom(seed);
  const grain = grainOf(way, one, other, rate);
  const texture = new Float32Array(Math.round(long * rate));
  const count = Math.round(grains * long);
  for (let index = 0; index < count; index += 1) {
    const at = Math.floor(((index + random()) / count) * texture.length);
    add(texture, grain, at, random() ** uneven * (random() < 0.5 ? -1 : 1));
  }
  const panels = Array.from({ length: seams }, () => [random() * 0.3, 0.6 + random() * 0.8]);
  for (let lap = 0; lap < laps; lap += 1) {
    panels.forEach(([loose = 0, hard = 1], panel) => {
      const share = (lap + (panel + loose) / seams) / laps;
      add(texture, grain, Math.floor(share * texture.length), hard * seam);
    });
  }
  const power = texture.reduce((sum, own) => sum + own * own, 0) / texture.length;
  const scale = LEVEL / (Math.sqrt(power) || 1);
  return texture.map((own) => Math.max(-1, Math.min(1, own * scale)));
};
