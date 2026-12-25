import type { Vector } from "../../space/types/vector.js";
import { DOWN, UP } from "../constants/directions.js";
import { GEOMETRY } from "../constants/geometry.js";
import type { Patch } from "../types/patch.js";
import type { Frame, Look, Rgb, Surface } from "../types/surface.js";
import { blend } from "./blend.js";
import { facingOf } from "./face.js";
import { pointIn } from "./solids.js";
import { uvOf } from "./trail.js";

export const gridCorners = (): (readonly [side: number, ahead: number])[] => {
  const { cell, patch: size } = GEOMETRY;
  return Array.from(
    { length: (size + 1) ** 2 },
    (_, index) => [Math.floor(index / (size + 1)) * cell, (index % (size + 1)) * cell] as const,
  );
};

export const facesOf = ({
  whole,
  pieces,
}: {
  readonly whole: number;
  readonly pieces: readonly (readonly unknown[])[];
}): number[][] => {
  const { patch: size } = GEOMETRY;
  const wide = size + 1;
  const cells = Array.from({ length: size * size }, (_, index) => index)
    .filter((index) => (whole >> index) & 1)
    .map((index) => {
      const at = Math.floor(index / size) * wide + (index % size);
      return [at, at + 1, at + wide + 1, at + wide];
    });
  let next = wide * wide;
  const rest = pieces.map((piece) => {
    const own = piece.map((_, index) => next + index);
    next += piece.length;
    return own;
  });
  return [...cells, ...rest];
};

export const slopeIn = ({ right, out }: Frame, [side, ahead]: readonly [number, number]): Vector => [
  -right[0] * side + out[0] * ahead,
  -Math.sqrt(Math.max(0, 1 - side * side - ahead * ahead)),
  -right[2] * side + out[2] * ahead,
];

export const spread = (patch: Patch, look: Look, trail: Rgb | null, hint: Vector): Surface[] => {
  const { at, shift, pieces, shades, trails, heights, slopes } = patch;
  const corners = [...gridCorners(), ...pieces.flat()];
  return facesOf(patch).map((face) => {
    const own = face.map((index) => ({ index, spot: corners[index] ?? ([0, 0] as const) }));
    const points = own.map(({ index, spot: [side, ahead] }) =>
      pointIn(at, [-side, heights?.[index] ?? 0, ahead]),
    );
    return {
      points,
      facing: slopes ? facingOf(points, hint) : hint,
      part: look.part,
      solid: true,
      color: look.color,
      colors: own.map(({ index }) =>
        trail ? blend(trail, look.color, trails?.[index] ?? 1) : look.color,
      ),
      uvs: own.map(({ spot: [side, ahead] }) => {
        const [u, v] = uvOf(look, side, ahead);
        return [u + shift[0], v + shift[1]] as const;
      }),
      shades: own.map(({ index }) => shades[index] ?? 1),
      ...(slopes ? { normals: own.map(({ index }) => slopeIn(at, slopes[index] ?? [0, 0])) } : {}),
    };
  });
};

export const floorPatch = (patch: Patch, look: Look, trail: Rgb | null): Surface[] =>
  spread(patch, look, trail, UP);

export const ceilingPatch = (patch: Patch, look: Look): Surface[] => spread(patch, look, null, DOWN);
