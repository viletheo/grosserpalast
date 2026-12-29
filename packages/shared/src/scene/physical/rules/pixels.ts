import { easeInOut } from "../../space/rules/ease.js";
import type { Pattern, Tones } from "../types/pattern.js";
import { randomAt } from "./random.js";

export const noise = (period: number, seed: number): Pattern => {
  const lattice = Float32Array.from({ length: period * period }, (_, index) =>
    randomAt(seed, index),
  );
  return (u, v) => {
    const [x, y] = [u * period, v * period];
    const [column, row] = [Math.floor(x), Math.floor(y)];
    const [tx, ty] = [easeInOut(x - column), easeInOut(y - row)];
    const left = column % period;
    const right = (column + 1) % period;
    const top = (row % period) * period;
    const bottom = ((row + 1) % period) * period;
    const at = (index: number) => lattice[index] ?? 0;
    const above = at(top + left) + (at(top + right) - at(top + left)) * tx;
    const below = at(bottom + left) + (at(bottom + right) - at(bottom + left)) * tx;
    return above + (below - above) * ty;
  };
};

export const layered = (period: number, octaves: number, seed: number): Pattern => {
  const layers = Array.from({ length: octaves }, (_, octave) => ({
    pattern: noise(period * 2 ** octave, seed + octave),
    weight: 1 / 2 ** (octave + 1),
  }));
  return (u, v) => layers.reduce((sum, { pattern, weight }) => sum + pattern(u, v) * weight, 0);
};

export const colored = (width: number, height: number, tones: Tones): Uint8Array => {
  const data = new Uint8Array(width * height * 4).fill(255);
  for (let index = 0; index < width * height; index += 1) {
    const color = tones(((index % width) + 0.5) / width, (Math.floor(index / width) + 0.5) / height);
    data.set(
      color.map((value) => Math.round(Math.min(1, Math.max(0, value)) * 255)),
      index * 4,
    );
  }
  return data;
};

export const greyscale = (width: number, height: number, pattern: Pattern): Uint8Array => {
  const data = new Uint8Array(width * height * 4).fill(255);
  for (let index = 0; index < width * height; index += 1) {
    const value = pattern(((index % width) + 0.5) / width, (Math.floor(index / width) + 0.5) / height);
    const level = Math.round(Math.min(1, Math.max(0, value)) * 255);
    data.fill(level, index * 4, index * 4 + 3);
  }
  return data;
};
