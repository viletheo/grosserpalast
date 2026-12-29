import type { Vector } from "../../space/types/vector.js";
import { UP } from "../constants/directions.js";
import type { Plant } from "../types/plant.js";
import type { Frame, Look, Surface } from "../types/surface.js";
import type { SkinPatch } from "./grounds.js";
import { facesOf, gridCorners } from "./patches.js";
import type { PlantForm } from "./plants.js";
import { pointIn } from "./solids.js";

export const LAND_SIDE = 7;

export type LandPatch = {
  readonly at: Frame;
  readonly place: readonly [u: number, v: number];
  readonly size: number;
  readonly whole: number;
  readonly pieces: SkinPatch["pieces"];
  readonly grid: readonly number[];
  readonly tips: readonly number[];
  readonly covers: readonly number[];
};

export type Sown = readonly [plant: Plant, form: PlantForm, seed: number];

const cornersOf = ({ pieces, size }: LandPatch) =>
  [...gridCorners(), ...pieces.flat()].map(([side, ahead]) => [side * size, ahead * size] as const);

export const landHeights = (patch: LandPatch): number[] => {
  const { grid, tips } = patch;
  return [
    ...gridCorners().map((_, index) => {
      const [column, row] = [Math.floor(index / 5), index % 5];
      return (grid[(column + 1) * LAND_SIDE + row + 1] ?? 0) / 100;
    }),
    ...tips.map((own) => own / 100),
  ];
};

const slopeAt = ({ grid, size }: LandPatch, side: number, ahead: number): readonly [number, number] => {
  const cell = 0.75 * size;
  const [a, b] = [Math.min(4, Math.max(0, side / cell)), Math.min(4, Math.max(0, ahead / cell))];
  const [column, row] = [Math.min(3, Math.floor(a)), Math.min(3, Math.floor(b))];
  const [s, t] = [a - column, b - row];
  const at = (x: number, z: number) => (grid[(x + 1) * LAND_SIDE + z + 1] ?? 0) / 100;
  const lean = (x: number, z: number): readonly [number, number] => [
    (at(x + 1, z) - at(x - 1, z)) / (cell * 2),
    (at(x, z + 1) - at(x, z - 1)) / (cell * 2),
  ];
  const [c00, c10, c01, c11] = [lean(column, row), lean(column + 1, row), lean(column, row + 1), lean(column + 1, row + 1)];
  const mix = (axis: 0 | 1) =>
    (c00[axis] * (1 - s) + c10[axis] * s) * (1 - t) + (c01[axis] * (1 - s) + c11[axis] * s) * t;
  return [mix(0), mix(1)];
};

export const STEEP = 1.15;

export const steepnessOf = (corners: readonly { readonly spot: readonly [number, number]; readonly height: number }[]): number =>
  corners.reduce((most, { spot: [x, z], height }, index) => {
    const next = corners[(index + 1) % corners.length];
    if (!next) return most;
    const long = Math.hypot(next.spot[0] - x, next.spot[1] - z);
    return long < 0.02 ? most : Math.max(most, Math.abs(next.height - height) / long);
  }, 0);

export const land = (
  patch: LandPatch,
  look: Look,
  spill: Look | null,
  _sown: readonly Sown[],
  cliff: Look | null = null,
): Surface[] => {
  const { at, place, covers } = patch;
  const corners = cornersOf(patch);
  const heights = landHeights(patch);
  const normals = corners.map(([side, ahead]): Vector => {
    const [dx, dz] = slopeAt(patch, side, ahead);
    const length = Math.hypot(dx, dz, 1);
    const { right, out } = at;
    return [(right[0] * dx - out[0] * dz) / length, 1 / length, (right[2] * dx - out[2] * dz) / length];
  });
  const faces = facesOf(patch);
  const layer = (own: Look, isCover: boolean): Surface[] =>
    faces.flatMap((face): Surface[] => {
      if (isCover && face.every((index) => (covers[index] ?? 0) === 0)) return [];
      const isSteep =
        cliff !== null &&
        steepnessOf(face.map((index) => ({ spot: corners[index] ?? ([0, 0] as const), height: heights[index] ?? 0 }))) > STEEP;
      if (isSteep && isCover) return [];
      const shown = isSteep ? cliff : own;
      const lean = face.reduce<Vector>((sum, index) => {
        const [nx, ny, nz] = normals[index] ?? UP;
        return [sum[0] + nx, sum[1] + ny, sum[2] + nz];
      }, [0, 0, 0]);
      const isAcross = Math.abs(lean[0] * at.right[0] + lean[2] * at.right[2]) > Math.abs(lean[0] * at.out[0] + lean[2] * at.out[2]);
      return [
        {
          points: face.map((index) => {
            const [side, ahead] = corners[index] ?? [0, 0];
            return pointIn(at, [-side, (heights[index] ?? 0) + (isCover ? 0.004 : 0), ahead]);
          }),
          facing: UP,
          part: shown.part,
          solid: !isCover,
          color: shown.color,
          uvs: face.map((index) => {
            const [side, ahead] = corners[index] ?? [0, 0];
            return isSteep
              ? ([(isAcross ? place[1] + ahead : place[0] + side), at.origin[1] + (heights[index] ?? 0)] as const)
              : ([place[0] + side, place[1] + ahead] as const);
          }),
          normals: face.map((index) => normals[index] ?? UP),
          ...(isCover ? { alphas: face.map((index) => 2 + (covers[index] ?? 0) / 20) } : {}),
        },
      ];
    });
  return [...layer(look, false), ...(spill && covers.length > 0 ? layer(spill, true) : [])];
};

export const asSkinPatch = (patch: LandPatch): SkinPatch => ({
  at: patch.at,
  shift: [0, 0],
  place: patch.place,
  whole: patch.whole,
  pieces: patch.pieces,
  shades: [],
  heights: landHeights(patch),
  size: patch.size,
});
