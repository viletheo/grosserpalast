import type { Vector } from "../../../space/types/vector.js";
import { UP } from "../../constants/directions.js";
import { CITY } from "../../constants/outdoors.js";
import type { Edge, Pad, Tower } from "../../types/outdoors.js";
import type { Rgb, Surface } from "../../types/surface.js";

export const facade = (from: Vector, to: Vector, bottom: number, tint: Rgb, shift: number): Surface => {
  const { window, storey, repeat } = CITY;
  const [x, z] = [to[0] - from[0], to[2] - from[2]];
  const length = Math.hypot(x, z) || 1;
  const [wide, tall] = [length / window / repeat, (from[1] - bottom) / storey / repeat];
  return {
    points: [
      [from[0], bottom, from[2]],
      [to[0], bottom, to[2]],
      to,
      from,
    ],
    facing: [-z / length, 0, x / length],
    part: "windows",
    color: tint,
    glow: 1,
    uvs: [
      [shift, -tall],
      [shift + wide, -tall],
      [shift + wide, 0],
      [shift, 0],
    ],
  };
};

export const facades = (edges: readonly Edge[], street: number, tint: Rgb): Surface[] =>
  edges.map(({ from, to, shift }) => facade(from, to, street, tint, shift));

export const towers = (own: readonly Tower[], street: number): Surface[] =>
  own.flatMap(({ center: [x, top, z], width, deep, lip, tint, shifts }) => {
    const [w, d] = [width / 2, deep / 2];
    const corners: Vector[] = [
      [x - w, top + lip, z - d],
      [x - w, top + lip, z + d],
      [x + w, top + lip, z + d],
      [x + w, top + lip, z - d],
    ];
    const sides = corners.map((from, index) => {
      const to = corners[(index + 1) % corners.length] ?? from;
      return facade(from, to, street, tint, shifts[index] ?? 0);
    });
    const roof: Surface = {
      points: corners.map(([cx, , cz]) => [cx, top, cz]),
      facing: UP,
      part: "ground",
      color: [0.3, 0.3, 0.38],
      uvs: corners.map(([cx, , cz]) => [cx / 3, cz / 3] as const),
    };
    const rim = lip
      ? corners.map((from, index): Surface => {
          const to = corners[(index + 1) % corners.length] ?? from;
          const { facing } = facade(from, to, street, tint, 0);
          return {
            points: [
              [from[0], top, from[2]],
              [to[0], top, to[2]],
              to,
              from,
            ],
            facing: [-facing[0], 0, -facing[2]],
            part: "plain",
            color: [0.4, 0.4, 0.5],
          };
        })
      : [];
    return [...sides, roof, ...rim];
  });

export const pads = (own: readonly Pad[], level: number): Surface[] =>
  own.map(({ center: [x, z], size: [wide, deep], lift, color }) => ({
    points: [
      [x - wide / 2, level + lift, z - deep / 2],
      [x + wide / 2, level + lift, z - deep / 2],
      [x + wide / 2, level + lift, z + deep / 2],
      [x - wide / 2, level + lift, z + deep / 2],
    ],
    facing: UP,
    part: "plain",
    color,
    glow: 1,
  }));
