import type { Look, Rgb, Uv } from "../types/surface.js";
import { blend } from "./blend.js";
import { fade } from "./light.js";

export const trailColor = (look: Look, trail: Rgb | null, distance: number): Rgb =>
  trail ? blend(trail, look.color, fade(distance - 0.55, 0.75, 0)) : look.color;

export const uvOf = ({ scale }: Look, across: number, along: number): Uv => [
  across / scale,
  along / scale,
];
