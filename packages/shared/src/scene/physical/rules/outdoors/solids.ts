import type { Vector } from "../../../space/types/vector.js";
import { SCENERY } from "../../constants/scenery.js";
import type { Placement, ReachedCrowd } from "../../types/outdoors.js";
import type { Surface } from "../../types/surface.js";

export const placedAt = (
  points: readonly Vector[],
  { position: [x, y, z], turn, size }: Placement,
): Vector[] => {
  const [cosine, sine] = [Math.cos(turn) * size, Math.sin(turn) * size];
  return points.map(([side, height, ahead]) => [
    x + side * cosine + ahead * sine,
    y + height * size,
    z - side * sine + ahead * cosine,
  ]);
};

export const crowdSolids = ({ name, placements, reached }: ReachedCrowd): Surface[] => {
  if (reached === 0) return [];
  const hulls = SCENERY[name]().filter(({ part }) => part === "hull");
  return placements
    .slice(0, reached)
    .flatMap((placement) =>
      hulls.map((hull) => ({ ...hull, points: placedAt(hull.points, placement), solid: true })),
    );
};
