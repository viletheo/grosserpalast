import type { Look, Rgb, Uv } from "../types/surface.js";
import { blend } from "./blend.js";
import { fade } from "./light.js";

export const trailColor = (look: Look, trail: Rgb | null, distance: number): Rgb =>
  trail ? blend(trail, look.color, fade(distance - 0.55, 0.75, 0)) : look.color;

export const uvOf = (look: Look, across: number, along: number): Uv => {
  if (look.part === "floor") return [across / 2 + 0.5, along / 4];
  if (look.part === "ceiling") return [across + 0.5, along + 0.5];
  return [across / look.scale, along / look.scale];
};
