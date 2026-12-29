import type { Vector } from "../../space/types/vector.js";
import type { Blinds, Gathered } from "../types/air.js";
import type { BakedSun, SentPane } from "../types/block.js";
import type { Baked, Lamp, Rgb, Surface } from "../types/surface.js";
import { createSpotMemory, spotKey, wayKeyOf } from "./spot-memory.js";

export const RAYS: readonly Vector[] = Array.from({ length: 14 }, (_, index): Vector => {
  const share = (index + 0.5) / 14;
  const [side, up] = [Math.sqrt(share), Math.sqrt(1 - share)];
  const turn = index * 2.399963;
  return [side * Math.cos(turn), up, side * Math.sin(turn)];
});

export const SOFT: readonly Vector[] = [
  [0, 0, 0],
  [0.34, -0.12, 0.1],
  [-0.28, -0.05, 0.26],
  [0.06, -0.2, -0.36],
];

export const AXES: readonly Vector[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

export type Screen = {
  readonly isEmpty: boolean;
  readonly blocks: (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => number;
  readonly hides: (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => boolean;
};

export const holdsSpot = (rings: readonly (readonly number[])[], x: number, z: number): boolean => {
  let inside = false;
  for (const ring of rings) {
    let [px, pz] = [ring[ring.length - 2] ?? 0, ring[ring.length - 1] ?? 0];
    for (let index = 0; index < ring.length; index += 2) {
      const [cx, cz] = [ring[index] ?? 0, ring[index + 1] ?? 0];
      if (cz > z !== pz > z && x < ((px - cx) * (z - cz)) / (pz - cz) + cx) inside = !inside;
      [px, pz] = [cx, cz];
    }
  }
  return inside;
};

export const createScreen = (groups: readonly Blinds[]): Screen => {
  const compiled = groups.map(({ low, high, walls, slabs }) => ({
    low,
    high,
    walls: Float64Array.from(walls),
    slabs: slabs.map(([level, rings]) => {
      let [left, back, right, front] = [Infinity, Infinity, -Infinity, -Infinity];
      rings.forEach((ring) =>
        ring.forEach((value, index) => {
          if (index % 2 === 0) [left, right] = [Math.min(left, value), Math.max(right, value)];
          else [back, front] = [Math.min(back, value), Math.max(front, value)];
        }),
      );
      return { level, rings, left, back, right, front };
    }),
  }));
  const nearestOn = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, isAny: boolean): number => {
      const dx = bx - ax;
      const dy = by - ay;
      const dz = bz - az;
      const minX = Math.min(ax, bx);
      const maxX = Math.max(ax, bx);
      const minZ = Math.min(az, bz);
      const maxZ = Math.max(az, bz);
      let nearest = 1;
      for (const { low, high, walls, slabs } of compiled) {
        if (maxX < low[0] || minX > high[0] || maxZ < low[2] || minZ > high[2]) continue;
        if (Math.max(ay, by) < low[1] || Math.min(ay, by) > high[1]) continue;
        if (dy > 1e-6 || dy < -1e-6) {
          for (const { level, rings, left, back, right, front } of slabs) {
            const t = (level - ay) / dy;
            if (t <= 0.001 || t >= nearest) continue;
            const x = ax + dx * t;
            const z = az + dz * t;
            if (x < left || x > right || z < back || z > front) continue;
            if (!holdsSpot(rings, x, z)) continue;
            if (isAny) return t;
            nearest = t;
          }
        }
        for (let index = 0; index < walls.length; index += 6) {
          const x = walls[index] as number;
          const z = walls[index + 1] as number;
          const nx = walls[index + 2] as number;
          const nz = walls[index + 3] as number;
          if ((x < minX && nx < minX) || (x > maxX && nx > maxX) || (z < minZ && nz < minZ) || (z > maxZ && nz > maxZ)) continue;
          const ex = nx - x;
          const ez = nz - z;
          const turn = dx * ez - dz * ex;
          if (turn < 1e-9 && turn > -1e-9) continue;
          const t = ((x - ax) * ez - (z - az) * ex) / turn;
          if (t <= 0.001 || t >= nearest) continue;
          const u = ((x - ax) * dz - (z - az) * dx) / turn;
          if (u < 0 || u > 1) continue;
          const y = ay + dy * t;
          if (y <= (walls[index + 4] as number) || y >= (walls[index + 5] as number)) continue;
          if (isAny) return t;
          nearest = t;
        }
      }
      return nearest;
  };
  return {
    isEmpty: groups.length === 0,
    blocks: (ax, ay, az, bx, by, bz) => nearestOn(ax, ay, az, bx, by, bz, false),
    hides: (ax, ay, az, bx, by, bz) => nearestOn(ax, ay, az, bx, by, bz, true) < 1,
  };
};

export const axesOf = ([x, y, z]: Vector): readonly [side: Vector, ahead: Vector] => {
  const side: Vector = Math.abs(y) > 0.9 ? [1, 0, 0] : [z, 0, -x];
  const length = Math.hypot(...side) || 1;
  const across: Vector = [side[0] / length, side[1] / length, side[2] / length];
  return [
    across,
    [
      y * across[2] - z * across[1],
      z * across[0] - x * across[2],
      x * across[1] - y * across[0],
    ],
  ];
};

export type Sunlight = (point: Vector, normal: Vector) => number;

const GLANCES = [
  [0, 0],
  [0.22, 0.12],
  [-0.18, 0.2],
  [0.12, -0.24],
  [-0.24, -0.1],
] as const;

export const sunWayOf = ({ toward }: Pick<BakedSun, "toward">): Vector => {
  const length = Math.hypot(...toward) || 1;
  return [-toward[0] / length, -toward[1] / length, -toward[2] / length];
};

export const createSunlight = (
  sun: BakedSun,
  panes: readonly SentPane[],
  screen: Screen,
  crowns: readonly (readonly [x: number, y: number, z: number, radius: number])[] = [],
): Sunlight => {
  const way = sunWayOf(sun);
  const flat = Math.hypot(way[0], way[2]) || 1;
  const across: Vector = [way[2] / flat, 0, -way[0] / flat];
  const isLit = ([x, y, z]: Vector): boolean => {
    if (sun.isOpen) return !screen.hides(x, y, z, x + way[0] * 34, y + way[1] * 34, z + way[2] * 34);
    return panes.some(([px, py, pz, side, ahead, tall, , , reach]) => {
      const facing = way[0] * ahead - way[2] * side;
      if (Math.abs(facing) < 1e-6) return false;
      const t = ((px - x) * ahead - (pz - z) * side) / facing;
      if (t < 0 || t > reach) return false;
      const up = y + way[1] * t - py;
      if (up < 0 || up > tall) return false;
      const along = ((x + way[0] * t - px) * side + (z + way[2] * t - pz) * ahead) / (side * side + ahead * ahead);
      return Math.abs(along) < 1;
    });
  };
  const spread = Float64Array.from(crowns.flat());
  const underCrowns = (x: number, y: number, z: number): number => {
    let open = 1;
    for (let at = 0; at < spread.length; at += 4) {
      const dx = (spread[at] as number) - x;
      const dy = (spread[at + 1] as number) - y;
      const dz = (spread[at + 2] as number) - z;
      const radius = spread[at + 3] as number;
      const along = dx * way[0] + dy * way[1] + dz * way[2];
      if (along < 0) continue;
      const square = dx * dx + dy * dy + dz * dz - along * along;
      if (square >= radius * radius) continue;
      const cover = Math.min(1, (radius - Math.sqrt(Math.max(0, square))) / (radius * 0.55));
      open *= 1 - 0.8 * cover;
    }
    return open;
  };
  return (point, normal) => {
    const facing = normal[0] * way[0] + normal[1] * way[1] + normal[2] * way[2];
    if (facing <= 0.02 || (!sun.isOpen && panes.length === 0)) return 0;
    const isFloor = normal[1] > 0.7;
    if (isFloor && !sun.isOpen) return 0;
    let count = 0;
    for (const [a, b] of GLANCES) {
      const from: Vector = [
        point[0] + normal[0] * 0.05 + across[0] * a,
        point[1] + normal[1] * 0.05 + (isFloor ? 0 : b),
        point[2] + normal[2] * 0.05 + across[2] * a + (isFloor ? b : 0),
      ];
      if (isLit(from)) count += 1;
    }
    return count === 0 ? 0 : (count / GLANCES.length) * underCrowns(point[0], point[1], point[2]);
  };
};

export type Gathering = {
  readonly light: Rgb;
  readonly way: Vector;
};

export const gather = (
  point: Vector,
  normal: Vector,
  lamps: readonly Lamp[],
  { ambient, sky, rim, reach }: Gathered,
  screen: Screen,
): Gathering => {
  const fx = point[0] + normal[0] * 0.045;
  const fy = point[1] + normal[1] * 0.045;
  const fz = point[2] + normal[2] * 0.045;
  let [red, green, blue] = [0, 0, 0];
  let [wx, wy, wz, total] = [0, 0, 0, 0];
  const take = (tint: Rgb, amount: number, x: number, y: number, z: number) => {
    red += tint[0] * amount;
    green += tint[1] * amount;
    blue += tint[2] * amount;
    const strength = amount * (tint[0] + tint[1] + tint[2]);
    wx += x * strength;
    wy += y * strength;
    wz += z * strength;
    total += strength;
  };
  for (const { position, tint, power } of lamps) {
    const x = position[0] - fx;
    const y = position[1] - fy;
    const z = position[2] - fz;
    const square = x * x + y * y + z * z;
    if (square > reach * reach) continue;
    const distance = Math.sqrt(square) || 1e-3;
    const facing = (x * normal[0] + y * normal[1] + z * normal[2]) / distance;
    if (facing <= 0) continue;
    const fall = (1 - square / (reach * reach)) ** 2 / (0.3 + square * 0.5);
    const amount = power * facing * fall;
    if (amount < 0.002) continue;
    const short = 1 - Math.min(0.9, 0.16 / distance);
    let seen = 0;
    for (const [sx, sy, sz] of SOFT)
      if (!screen.hides(fx, fy, fz, fx + x * short + sx, fy + y * short + sy, fz + z * short + sz)) seen += 1 / SOFT.length;
    if (seen === 0) continue;
    take(tint, amount * seen, x / distance, y / distance, z / distance);
  }
  const [side, ahead] = axesOf(normal);
  const far = 9;
  for (const [a, up, b] of RAYS) {
    const x = side[0] * a + normal[0] * up + ahead[0] * b;
    const y = side[1] * a + normal[1] * up + ahead[1] * b;
    const z = side[2] * a + normal[2] * up + ahead[2] * b;
    const hit = screen.blocks(fx, fy, fz, fx + x * far, fy + y * far, fz + z * far);
    if (hit >= 1) {
      const share = Math.max(0, Math.min(1, y * 1.6 + 0.15));
      const under = y < -0.05 ? 0.35 : 1;
      take(
        [
          (rim[0] + (sky[0] - rim[0]) * share) * under,
          (rim[1] + (sky[1] - rim[1]) * share) * under,
          (rim[2] + (sky[2] - rim[2]) * share) * under,
        ],
        1 / RAYS.length,
        x,
        y,
        z,
      );
    } else {
      const open = Math.min(1, (hit * far) / 1.6);
      take(ambient, (0.06 + 0.94 * open * open) / RAYS.length, x, y, z);
    }
  }
  const length = Math.sqrt(wx * wx + wy * wy + wz * wz);
  const share = total > 0 ? length / total : 0;
  return {
    light: [red, green, blue],
    way: length > 1e-6 ? [(wx / length) * share, (wy / length) * share, (wz / length) * share] : [0, 0, 0],
  };
};

export const lit = (
  surfaces: readonly Surface[],
  lamps: readonly Lamp[],
  gathered: Gathered,
  screen: Screen,
  sunlight?: Sunlight,
): Baked[] => {
  const known = createSpotMemory<Gathering>();
  const cubes = createSpotMemory<Gathering>();
  const isBare = screen.isEmpty && lamps.length === 0;
  const [ox, oy, oz] = (surfaces[0]?.points[0] ?? [0, 0, 0]).map(Math.round) as [number, number, number];
  const gatherAt = (point: Vector, normal: Vector): Gathering => {
    const spot = isBare ? 0 : spotKey((point[0] - ox) * 50, (point[1] - oy) * 50, (point[2] - oz) * 50);
    const fine = isBare ? 6 : 4;
    const way = wayKeyOf(normal[0] * fine, normal[1] * fine, normal[2] * fine);
    return known.find(spot, way) ?? known.keep(spot, way, gather(point, normal, lamps, gathered, screen));
  };
  const cubeAt = (probe: Vector, normal: Vector): Gathering => {
    const light: [number, number, number] = [0, 0, 0];
    const way: [number, number, number] = [0, 0, 0];
    const place: Vector = isBare
      ? [0, 0, 0]
      : [Math.round(probe[0] * 2) / 2, Math.round(probe[1] * 2) / 2, Math.round(probe[2] * 2) / 2];
    const spot = spotKey((place[0] - ox) * 2, (place[1] - oy) * 2, (place[2] - oz) * 2);
    for (let axis = 0; axis < AXES.length; axis += 1) {
      const own = AXES[axis] as Vector;
      const facing = normal[0] * own[0] + normal[1] * own[1] + normal[2] * own[2];
      if (facing <= 0) continue;
      const found = cubes.find(spot, axis) ?? cubes.keep(spot, axis, gather(place, own, lamps, gathered, screen));
      const share = facing * facing;
      light[0] += found.light[0] * share;
      light[1] += found.light[1] * share;
      light[2] += found.light[2] * share;
      way[0] += found.way[0] * share;
      way[1] += found.way[1] * share;
      way[2] += found.way[2] * share;
    }
    return { light, way };
  };
  const shares = createSpotMemory<number>();
  const shareAt = (point: Vector, normal: Vector): number => {
    if (!sunlight) return 0;
    const spot = spotKey((point[0] - ox) * 12, (point[1] - oy) * 12, (point[2] - oz) * 12);
    const way = wayKeyOf(normal[0] * 2, normal[1] * 2, normal[2] * 2);
    return shares.find(spot, way) ?? shares.keep(spot, way, sunlight(point, normal));
  };
  return surfaces.map(
    ({ points, facing, part, color, colors, uvs, shades, normals, alphas, glow, solid, sway, probe, sunny }) => {
      const all = points.map((point, index) =>
        glow === undefined && part !== "hull" && part !== "gloom"
          ? probe
            ? cubeAt(probe, normals?.[index] ?? facing)
            : gatherAt(point, normals?.[index] ?? facing)
          : { light: [glow ?? 1, glow ?? 1, glow ?? 1] as const, way: [0, 0, 0] as const },
      );
      return {
        points,
        facing,
        part,
        ...(uvs ? { uvs } : {}),
        ...(solid === undefined ? {} : { solid }),
        ...(alphas ? { blends: true } : {}),
        normals: points.map((_, index) => normals?.[index] ?? facing),
        tints: points.map((_, index) => {
          const [r, g, b] = colors?.[index] ?? color;
          return [r, g, b, alphas?.[index] ?? 1] as const;
        }),
        lights: all.map(({ light: [r, g, b] }, index) => {
          const shade = shades?.[index] ?? 1;
          const point = points[index];
          const share =
            sunny ?? (glow === undefined && point && part !== "hull" ? shareAt(probe ?? point, normals?.[index] ?? facing) : 0);
          return [r * shade, g * shade, b * shade, sway?.[index] ?? -share] as const;
        }),
        ways: all.map(({ way }) => way),
      };
    },
  );
};
