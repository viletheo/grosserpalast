import { BRONZE, IRON, OAK, STEEL } from "../../constants/paints.js";
import type { Frame, Look, Surface } from "../../types/surface.js";
import { block } from "../hulls.js";
import { box, shadow } from "../solids.js";

export const pier = (f: Frame, tall: number, paint: Look, carved: boolean): Surface[] => {
  const band = carved ? OAK : STEEL;
  return [
    ...box(f, [0, tall / 2, 0.33], [0.47, tall, 0.49], paint, ["bottom", "top"]),
    ...box(f, [0, 0.27, 0.33], [0.64, 0.54, 0.64], band),
    ...box(f, [0, tall - 0.2, 0.4], [0.74, 0.4, 0.77], band),
    ...[0.55, tall - 0.42].flatMap((y) => box(f, [0, y, 0.33], [0.57, 0.08, 0.56], carved ? IRON : BRONZE)),
    ...shadow(f, [0, 0, 0.35], [0.62, 0.62]),
    ...block(f, [0, tall / 2, 0.34], [0.56, tall, 0.61]),
  ];
};
