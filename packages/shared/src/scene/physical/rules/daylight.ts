import { add, cross, dot, scaled, unit } from "../../space/rules/vector.js";
import type { Vector } from "../../space/types/vector.js";
import { UP } from "../constants/directions.js";
import type { Beam, Opening, Sun } from "../types/daylight.js";
import { pointIn } from "./solids.js";

export const cornersOf = ({ frame, size: [wide, tall] }: Opening): Vector[] =>
  [-1, 1].flatMap((side) =>
    [-1, 1].map((above) => pointIn(frame, [(side * wide) / 2, (above * tall) / 2, 0])),
  );

export const beamOf = ({ toward, openings }: Pick<Sun, "toward" | "openings">): Beam => {
  const forward = unit(toward);
  const right = unit(cross(UP, forward));
  const up = cross(forward, right);
  const corners = openings.flatMap(cornersOf);
  const middle = scaled(
    corners.reduce<Vector>((sum, corner) => add(sum, corner), [0, 0, 0]),
    1 / Math.max(1, corners.length),
  );
  const reach = corners.map((corner) => {
    const away = add(corner, middle, -1);
    return Math.hypot(dot(away, right), dot(away, up));
  });
  return { forward, right, up, center: middle, half: Math.max(0.5, ...reach) * 1.06 };
};

export const landingOf = ({ frame }: Opening, toward: Vector, floor: number): Vector => {
  const way = unit(toward);
  const down = Math.min(-0.05, way[1]);
  return add(frame.origin, way, (floor - frame.origin[1]) / down);
};
