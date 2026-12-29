import type { Sun } from "../../types/outdoors.js";
import type { Baked, Surface } from "../../types/surface.js";
import { dot } from "../face.js";

export const sunlit = (surfaces: readonly Surface[], { way, ambient, direct }: Sun): Baked[] =>
  surfaces
    .filter(({ part }) => part !== "hull" && part !== "shade")
    .map(({ points, facing, part, color, colors, uvs, shades, normals, alphas, glow }) => ({
      points,
      facing,
      part,
      solid: false,
      ...(uvs ? { uvs } : {}),
      ...(alphas ? { blends: true } : {}),
      tints: points.map((_, index) => {
        const own = colors?.[index] ?? color;
        const sun = Math.max(0, dot(normals?.[index] ?? facing, way));
        const at = (part: 0 | 1 | 2) =>
          Math.min(1, own[part] * (glow ?? (ambient[part] + direct[part] * sun) * (shades?.[index] ?? 1)));
        return [at(0), at(1), at(2), alphas?.[index] ?? 1] as const;
      }),
    }));
