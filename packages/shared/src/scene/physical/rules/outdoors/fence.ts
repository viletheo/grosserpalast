import type { Fence } from "../../types/outdoors.js";
import type { Surface } from "../../types/surface.js";
import { hullLook } from "../hulls.js";

export const fence = ({ low, high, lines }: Fence): Surface[] =>
  lines.map(([x, z, toX, toZ]): Surface => {
    const length = Math.hypot(toX - x, toZ - z) || 1;
    return {
      points: [
        [x, low, z],
        [toX, low, toZ],
        [toX, high, toZ],
        [x, high, z],
      ],
      facing: [(z - toZ) / length, 0, (toX - x) / length],
      part: hullLook().part,
      color: hullLook().color,
      solid: true,
    };
  });
