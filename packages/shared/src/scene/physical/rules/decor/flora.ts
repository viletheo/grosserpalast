import { FROST, OAK, SNOW, SPRUCE } from "../../constants/paints.js";
import type { Frame, Look, Rgb, Surface } from "../../types/surface.js";
import { block, post } from "../hulls.js";
import { blob, prism, spike, strut } from "../shapes.js";
import { pointIn, shadow } from "../solids.js";

export const crown = (f: Frame, leaf: Rgb, pine: boolean, variant: number): Surface[] => {
  const y = 3.2 + variant * 0.08;
  if (pine) {
    return [
      ...prism(f, [0, -0.5, 0], 0.24, 5.6, 7, OAK, 0.08),
      ...[0, 1, 2, 3].flatMap((i) => {
        const radius = 1.67 - 0.29 * i;
        const base = 1.8 + 1.05 * i;
        return [
          ...prism(f, [0, base, 0], radius, 1.92, 9, SPRUCE, 0.04),
          ...prism(f, [0, base + 0.28, 0], radius * 0.91, 1.82, 9, SNOW, 0),
        ];
      }),
      ...post(f, [0, -0.5, 0], 0.25, 5),
    ];
  }
  return [
    ...prism(f, [0, -0.5, 0], 0.27, y + 0.75, 7, OAK, 0.105),
    ...[-1, 1].flatMap((n) => [
      ...strut(pointIn(f, [0, 1.6, 0]), pointIn(f, [n * 1.05, y, 0.24 * n]), 0.14, OAK),
      ...blob(f, [1.02 * n, y + 0.26 * n, 0.24 * n], [1.27, 1.13, 1.36], leaf, variant + n + 5, 0.42),
    ]),
    ...blob(f, [0, y + 0.9, -0.21], [1.74, 1.48, 1.57], leaf, variant + 9, 0.34),
    ...post(f, [0, -0.5, 0], 0.25, y),
  ];
};

export const tree = (f: Frame, leaf: Rgb, pine: boolean, variant: number): Surface[] => [
  ...crown(f, leaf, pine, variant),
  ...shadow(f, [0, 0, 0], [2.1, 1.88], 0.38),
];

export const outcrop = (f: Frame, rock: Look, cap: Rgb, high: number, variant: number): Surface[] => [
  ...prism(f, [0, -0.2, 0], 0.64, high + 0.2, 7, rock, 0.48),
  ...prism(f, [0, high - 0.04, 0], 0.51, 0.16, 7, cap, 0.33),
  ...prism(f, [0.43, -0.08, 0.18], 0.34, high * 0.52, 5, rock, 0.24),
  ...prism(f, [-0.41, -0.08, 0.19], 0.31, high * (0.31 + variant * 0.035), 6, rock, 0.18),
  ...block(f, [0, high / 2, 0], [1.18, high + 0.2, 1.03]),
  ...shadow(f, [0, 0, 0], [1.23, 1.12]),
];

export const tuft = (f: Frame, leaf: Rgb, snowy: boolean, variant: number): Surface[] => snowy
  ? [0, 1].flatMap((i) => blob(f, [i * 0.38 - 0.18, 0, 0], [0.46, 0.28 + i * 0.11, 0.32], FROST, variant + i))
  : Array.from({ length: 9 }, (_, i) => {
      const a = i * 2.4 + variant;
      const x = Math.cos(a);
      const z = Math.sin(a);
      return spike(
        pointIn(f, [x * 0.16, -0.08, z * 0.16]),
        pointIn(f, [x * 0.37, 0.26 + (i % 3) * 0.09, z * 0.36]), 0.07, leaf,
      );
    }).flat();
