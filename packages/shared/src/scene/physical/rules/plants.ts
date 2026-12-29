import type { Vector } from "../../space/types/vector.js";
import type { Atom } from "../types/atom.js";
import type { Gathered } from "../types/air.js";
import type { Plant, PlantCrowd } from "../types/plant.js";
import type { Frame, Lamp, Look, Rgb, Surface } from "../types/surface.js";
import { cellOrder } from "./clumps.js";
import { gather, holdsSpot, type Screen, type Sunlight } from "./gather.js";
import type { SkinPatch } from "./grounds.js";
import { ballFaces, placerIn } from "./models.js";
import { STEEP, asSkinPatch, steepnessOf } from "./land.js";
import { facesOf, gridCorners } from "./patches.js";
import { randomAt } from "./random.js";
import { pointIn } from "./solids.js";
import { warpAt } from "./warp.js";

export type PlantForm = {
  readonly many: number;
  readonly size: number;
};

export type Planted = {
  readonly plant: Plant;
  readonly foot: Vector;
  readonly turn: number;
  readonly size: number;
  readonly seed: number;
};

export const TRUNKS: Readonly<Partial<Record<Plant["name"], number>>> = {
  tree: 0.42,
  fir: 0.46,
  palm: 0.3,
  cypress: 0.55,
};

export const CROWNS: Readonly<Partial<Record<Plant["name"], readonly [height: number, radius: number]>>> = {
  tree: [5.3, 2.7],
  fir: [6.4, 2.1],
  palm: [5.7, 1.7],
  cypress: [4.6, 1.2],
};

const varied = (color: Rgb, seed: number, index: number, amount: number): Rgb => {
  const light = 1 + (randomAt(seed, index) - 0.5) * amount * 2;
  const warm = 1 + (randomAt(seed, index + 31) - 0.5) * amount;
  return [color[0] * light * warm, color[1] * light, color[2] * light];
};

export const boulder = (at: Frame, radii: Vector, look: Look, seed: number, solid = true): Surface[] => {
  const placer = placerIn(at);
  return ballFaces([0, radii[1] * 0.45, 0], radii, 0.24, seed, placer).map((own) => ({
    ...own,
    part: look.part,
    color: varied(look.color, seed, 3, 0.08),
    solid,
    probe: pointIn(at, [0, radii[1] * 1.2, 0]),
  }));
};

export const grown = (at: Frame, plant: Plant, size: number, _seed: number): Surface[] => {
  const wide = (TRUNKS[plant.name] ?? 0) * size;
  if (wide === 0) return [];
  const corner = (index: number, height: number): Vector => {
    const turn = (index / 6) * Math.PI * 2;
    return pointIn(at, [Math.cos(turn) * wide, height, Math.sin(turn) * wide]);
  };
  return Array.from({ length: 6 }, (_, index): Surface => {
    const turn = ((index + 0.5) / 6) * Math.PI * 2;
    return {
      points: [corner(index, -0.4), corner(index + 1, -0.4), corner(index + 1, 2.6), corner(index, 2.6)],
      facing: [
        at.right[0] * Math.cos(turn) + at.out[0] * Math.sin(turn),
        0,
        at.right[2] * Math.cos(turn) + at.out[2] * Math.sin(turn),
      ],
      part: "hull",
      color: [0, 0, 0],
      solid: true,
    };
  });
};

export const growth = (_patch: SkinPatch, _plant: Plant, _form: PlantForm, _seed: number): Surface[] => [];

export const spreadOver = (patch: SkinPatch, plant: Plant, { many, size }: PlantForm, seed: number): Planted[] => {
  const { at, pieces, heights, covers, size: scale = 1 } = patch;
  const corners = [...gridCorners(), ...pieces.flat()].map(([side, ahead]) => [side * scale, ahead * scale] as const);
  return facesOf(patch).flatMap((face, order): Planted[] => {
    const own = face.map((index) => ({
      spot: corners[index] ?? ([0, 0] as const),
      height: heights?.[index] ?? 0,
      cover: covers?.[index] ?? 1,
    }));
    const area = Math.abs(
      own.reduce((sum, { spot: [x, z] }, index) => {
        const [nx, nz] = own[(index + 1) % own.length]?.spot ?? [x, z];
        return sum + x * nz - nx * z;
      }, 0) / 2,
    );
    if (steepnessOf(own) > STEEP) return [];
    const start = Math.floor(randomAt(seed, order) * 65536);
    const wanted = area * many;
    const count = Math.floor(wanted) + (randomAt(start, 5) < wanted % 1 ? 1 : 0);
    if (count === 0) return [];
    const ring = own.flatMap(({ spot }) => [...spot]);
    const [xs, zs] = [own.map(({ spot }) => spot[0]), own.map(({ spot }) => spot[1])];
    const [left, right, back, front] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    return Array.from({ length: count }, (_, index): Planted[] => {
      const random = (which: number) => randomAt(start + index * 17, which);
      const [x, z] = [left + (right - left) * random(1), back + (front - back) * random(2)];
      if (own.length !== 4 && !holdsSpot([ring], x, z)) return [];
      const weights = own.map(({ spot }) => 1 / (0.01 + (spot[0] - x) ** 2 + (spot[1] - z) ** 2));
      const total = weights.reduce((sum, weight) => sum + weight, 0);
      const mean = (value: (corner: (typeof own)[number]) => number) =>
        own.reduce((sum, corner, which) => sum + value(corner) * (weights[which] ?? 0), 0) / total;
      const cover = mean((corner) => corner.cover);
      if (cover < random(3) * 0.9 + 0.05) return [];
      return [
        {
          plant: { ...plant, variant: Math.floor(random(4) * 3) },
          foot: pointIn(at, [-x, mean((corner) => corner.height) - 0.015, z]),
          turn: random(5) * 6.28,
          size: size * (0.68 + 0.62 * random(6)) * (0.62 + 0.38 * cover),
          seed: start + index * 17,
        },
      ];
    }).flat();
  });
};

export const plantsIn = (atoms: readonly Atom[]): Planted[] =>
  atoms.flatMap((atom): Planted[] => {
    if (atom.name === "growth") return spreadOver(...atom.args);
    if (atom.name === "land") {
      const [patch, , , sown] = atom.args;
      const own = asSkinPatch(patch);
      return sown.flatMap(([plant, form, seed]) => spreadOver(own, plant, form, seed));
    }
    if (atom.name !== "grown") return [];
    const [{ origin, out }, plant, size, seed] = atom.args;
    return [{ plant, foot: origin, turn: Math.atan2(out[0], out[2]), size, seed }];
  });

export const crownsOf = (planted: readonly Planted[]): (readonly [number, number, number, number])[] =>
  planted.flatMap(({ plant: { name }, foot: [x, y, z], size }) => {
    const crown = CROWNS[name];
    return crown ? [[x, y + crown[0] * size, z, crown[1] * size] as const] : [];
  });

export const plantKey = ({ name, variant, fine, leaf, bark }: Plant): string =>
  [name, variant, fine ? 1 : 0, leaf.part, ...leaf.color, bark.part, ...bark.color].join(",");

export const plantCrowds = (
  planted: readonly Planted[],
  lamps: readonly Lamp[],
  gathered: Gathered,
  screen: Screen,
  warp: number,
  sunlight?: Sunlight,
  tint: Rgb = [0, 0, 0],
): PlantCrowd[] => {
  const known = new Map<string, Rgb>();
  const lightAt = ([x, y, z]: Vector): Rgb => {
    const cell: Vector = screen.isEmpty && lamps.length === 0
      ? [0, 0, 0]
      : [Math.round(x / 1.3) * 1.3, Math.round(y / 1.3) * 1.3, Math.round(z / 1.3) * 1.3];
    const key = cell.map((value) => value.toFixed(1)).join(",");
    const found = known.get(key);
    if (found) return found;
    const own = (normal: Vector, share: number): Rgb => {
      const { light } = gather(cell, normal, lamps, gathered, screen);
      return [light[0] * share, light[1] * share, light[2] * share];
    };
    const parts = [
      own([0, 1, 0], 0.55),
      own([1, 0, 0], 0.17),
      own([-1, 0, 0], 0.17),
      own([0, 0, 1], 0.17),
      own([0, 0, -1], 0.17),
    ];
    const share = sunlight?.([x, y, z], [0, 1, 0]) ?? 0;
    const sun = tint.map((own) => own * share * 0.3);
    const mean = ((sun[0] ?? 0) + (sun[1] ?? 0) + (sun[2] ?? 0)) / 3;
    const light: Rgb = [0, 1, 2].map(
      (axis) => parts.reduce((sum, part) => sum + (part[axis] ?? 0), 0) + 0.62 * (0.55 * (sun[axis] ?? 0) + 0.45 * mean),
    ) as unknown as Rgb;
    known.set(key, light);
    return light;
  };
  const groups = new Map<string, Planted[]>();
  planted.forEach((own) => {
    const key = plantKey(own.plant);
    const group = groups.get(key) ?? [];
    group.push(own);
    groups.set(key, group);
  });
  return [...groups.values()].flatMap((group): PlantCrowd[] => {
    const own = group
      .map((planted) => ({ ...planted, place: warpAt(planted.foot, warp) }))
      .sort((first, second) => cellOrder(first.place, second.place));
    const [first] = own;
    if (!first) return [];
    const matrices = new Float32Array(own.length * 16);
    const tints = new Float32Array(own.length * 3);
    const lights = new Float32Array(own.length * 3);
    own.forEach(({ plant, place: [x, y, z], turn, size, seed }, index) => {
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const isTree = plant.name in TRUNKS;
      const [tall, wide] = [size * (0.92 + 0.18 * randomAt(seed, 8)), size * (0.93 + 0.16 * randomAt(seed, 9))];
      const lean = (randomAt(seed, 10) - 0.5) * (isTree ? 0.07 : 0.22);
      matrices.set(
        [c * wide, lean * wide, -s * wide, 0, lean * tall * 0.6, tall, lean * tall, 0, s * wide, 0, c * wide, 0, x, y, z, 1],
        index * 16,
      );
      const bright = 0.84 + 0.32 * randomAt(seed, 11);
      const warm = 1 + (randomAt(seed, 12) - 0.5) * 0.22;
      tints.set([bright * warm, bright, bright * (2 - warm) * 0.98], index * 3);
      lights.set(lightAt([x, y + (isTree ? 2.4 : 0.5) * size, z]), index * 3);
    });
    return [{ plant: first.plant, matrices, tints, lights }];
  });
};
