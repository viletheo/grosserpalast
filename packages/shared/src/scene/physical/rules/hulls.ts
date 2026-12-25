import type { Vector } from "../../space/types/vector.js";
import type { Frame, Look, Surface } from "../types/surface.js";
import { prism } from "./shapes.js";
import { box } from "./solids.js";

export const hullLook = (): Look => ({ part: "hull", color: [0, 0, 0], scale: 1 });

export const post = (
  frame: Frame,
  center: Vector,
  radius: number,
  tall: number,
): Surface[] => prism(frame, center, radius, tall, 10, hullLook());

export const block = (frame: Frame, center: Vector, size: Vector): Surface[] =>
  box(frame, center, size, hullLook(), ["bottom"]);
