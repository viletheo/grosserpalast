import { BRONZE, IRON, IVORY } from "../../constants/paints.js";
import type { Frame, Rgb, Surface } from "../../types/surface.js";
import { glowing, prism } from "../shapes.js";
import { post } from "../hulls.js";
import { box, sheet, shadow } from "../solids.js";

export const overhead = (
  f: Frame, height: number, light: Rgb, form: "panel" | "crack" | "cage", wet: boolean,
): Surface[] => {
  const y = Math.min(height - 0.22, 3.6);
  const body = (): Surface[] => {
    if (form === "crack") {
      return [-1, 0, 1].flatMap((n) =>
        glowing(prism(f, [n * 0.22, height + 0.04, n * 0.16], 0.25, -0.42 - 0.15 * n, 5, light, 0.02), 0.78),
      );
    }
    const rod = prism(f, [0, y, 0], 0.035, height - y + 0.08, 5, IRON);
    if (form === "panel") {
      return [
        ...rod,
        ...box(f, [0, y, 0], [1.35, 0.13, 0.48], IRON),
        ...[-1, 1].flatMap((n) =>
          glowing(box(f, [0, y - 0.08, n * 0.1], [1.22, 0.05, 0.15], light), 1)),
      ];
    }
    return [
      ...rod,
      ...prism(f, [0, y - 0.08, 0], 0.45, 0.16, 8, BRONZE, 0.17),
      ...glowing(prism(f, [0, y - 0.35, 0], 0.17, 0.27, 8, light, 0.29), 1),
      ...prism(f, [0, y - 0.36, 0], 0.2, 0.04, 8, IRON),
    ];
  };
  return [
    ...body(),
    ...(wet ? [0.12, 0.33, 0.67].map((width, i) => ({
      ...sheet(f, [0, 0.011 + i * 0.001, 0], [width, 1.55 - i * 0.26], light),
      alphas: [0.035, 0.09, 0.035, 0.09],
    })) : []),
  ];
};

export const standard = (f: Frame, light: Rgb, height: number): Surface[] => [
  ...prism(f, [0, 0, 0.26], 0.19, 0.38, 8, IRON, 0.14),
  ...prism(f, [0, 0.35, 0.26], 0.09, height - 0.35, 8, IRON, 0.055),
  ...prism(f, [0, height - 0.12, 0.26], 0.12, 0.15, 8, BRONZE, 0.24),
  ...glowing(prism(f, [0, height, 0.26], 0.16, 0.49, 6, light, 0.22), 1),
  ...prism(f, [0, height + 0.49, 0.26], 0.3, 0.22, 6, IRON, 0.04),
  ...prism(f, [0, height + 0.71, 0.26], 0.045, 0.09, 5, IVORY),
  ...shadow(f, [0, 0, 0.26], [0.4, 0.4]),
  ...post(f, [0, 0, 0.26], 0.15, height + 0.71),
];
