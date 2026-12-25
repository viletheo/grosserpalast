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

export const slabPattern = (): Pattern => {
  const [stains, grain] = [layered(5, 5, 23), noise(128, 7)];
  return (u, v) => {
    const joint = Math.min(Math.min(u, 1 - u) * 2, Math.min(v, 1 - v) * 4);
    if (joint < 0.012) return 0.42;
    const stain = 0.93 + 0.16 * (stains(u, v) - 0.5);
    return joint < 0.03 ? stain * 0.86 : stain + 0.03 * (grain(u, v) - 0.5);
  };
};

export const ceilingPattern = (): Pattern => {
  const height = layered(12, 3, 41);
  const step = 1 / 256;
  return (u, v) => {
    const edge = Math.min(u, 1 - u, v, 1 - v);
    if (edge < 0.013) return 0.16;
    if (edge < 0.021) return 0.45;
    const relief = (height(u, v) - height(u + step, v + step)) * 2.1;
    return (0.86 + relief) * (edge < 0.045 ? 0.9 : 1);
  };
};

export const groundPattern = (): Pattern => {
  const [patches, grain] = [layered(6, 5, 61), noise(128, 9)];
  return (u, v) => 0.86 + 0.34 * (patches(u, v) - 0.5) + 0.12 * (grain(u, v) - 0.5);
};

export const leavesPattern = (): Pattern => {
  const [clumps, small, tips] = [noise(12, 71), noise(28, 73), noise(64, 79)];
  return (u, v) => {
    const depth = clumps(u, v) * 0.4 + small(u, v) * 0.4 + tips(u, v) * 0.3;
    const bright = depth > 0.62 ? 1 : depth > 0.5 ? 0.82 : depth > 0.38 ? 0.6 : 0.36;
    return bright * (0.9 + 0.2 * tips(v, u));
  };
};

export const rockPattern = (): Pattern => {
  const [mass, crack] = [layered(5, 5, 83), layered(4, 4, 89)];
  return (u, v) => {
    const line = Math.abs(crack(u, v) - 0.47);
    const body = 0.82 + 0.85 * (mass(u, v) - 0.47);
    return line < 0.03 ? body * (0.82 + 6 * line) : body;
  };
};

export const windowsPattern = (count: number): Tones => {
  const grain = noise(64, 97);
  return (u, v) => {
    const [column, row] = [Math.floor(u * count), Math.floor(v * count)];
    const [x, y] = [u * count - column, v * count - row];
    const seed = column * 131 + row * 977;
    const isPane = x > 0.2 && x < 0.8 && y > 0.24 && y < 0.8;
    if (!isPane) {
      const wall = 0.115 + 0.03 * (grain(u, v) - 0.5) + (y > 0.93 ? 0.035 : 0);
      return [wall, wall * 0.98, wall * 1.4];
    }
    if (Math.abs(x - 0.5) < 0.03) return [0.05, 0.05, 0.08];
    const roll = randomAt(seed, 1);
    const light = 0.55 + randomAt(seed, 2) * 0.45;
    if (roll < 0.24) return [light, light * 0.76, light * 0.42];
    if (roll < 0.32) return [light * 0.62, light * 0.84, light];
    return [0.055, 0.065, 0.12 + 0.03 * randomAt(seed, 3)];
  };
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
