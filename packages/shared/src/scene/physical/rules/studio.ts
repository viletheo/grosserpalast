import { unit } from "../../space/rules/vector.js";
import type { Vector } from "../../space/types/vector.js";
import type { Rgb } from "../types/surface.js";

export const FACES: readonly ((u: number, v: number) => Vector)[] = [
  (u, v) => [1, -v, -u],
  (u, v) => [-1, -v, u],
  (u, v) => [u, 1, v],
  (u, v) => [u, -1, -v],
  (u, v) => [u, -v, 1],
  (u, v) => [-u, -v, -1],
];

export const between = (from: number, to: number, value: number): number => {
  const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return share * share * (3 - 2 * share);
};

export const studioLight = ([x, y, z]: Vector): Rgb => {
  if (y < 0) {
    const floor = 0.6 - 0.22 * between(0, 0.9, -y);
    return [floor, floor * 0.985, floor * 0.96];
  }
  const [across, along] = [x / Math.max(y, 0.05), z / Math.max(y, 0.05)];
  const lamp = [-1.15, 1.15].reduce((most, side) => {
    const near = between(0.62, 0.42, Math.abs(across - side)) * between(1.9, 1.5, Math.abs(along));
    return Math.max(most, near);
  }, 0);
  const wall = 0.5 + 0.2 * between(0, 0.8, y) - 0.12 * between(0.25, 0, y);
  const light = wall + (1 - wall) * lamp;
  return [light * 0.985, light * 0.995, light];
};

export const studioFace = (face: number, pixels: number): Uint8Array =>
  Uint8Array.from(
    Array.from({ length: pixels * pixels }, (_, index) => {
      const [column, row] = [index % pixels, Math.floor(index / pixels)];
      const [u, v] = [column, row].map((own) => ((own + 0.5) / pixels) * 2 - 1);
      const way = FACES[face]?.(u ?? 0, v ?? 0) ?? [0, 1, 0];
      return [...studioLight(unit(way)).map((own) => Math.round(own * 255)), 255];
    }).flat(),
  );
