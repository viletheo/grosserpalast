import { easeInOut } from "../../space/rules/ease.js";
import type { Vector } from "../../space/types/vector.js";
import type { AmbientPath, Lighting, Rgb } from "../types/surface.js";

export const fade = (distance: number, reach: number, darkest: number): number =>
  darkest + (1 - darkest) * easeInOut(Math.min(1, Math.max(0, distance / reach)));

export const ambientAt = ({ samples }: AmbientPath, point: Vector): Rgb => {
  let [nearest, found]: [number, Rgb] = [Infinity, [0, 0, 0]];
  for (const { position, light } of samples) {
    const [x, y, z] = [position[0] - point[0], position[1] - point[1], position[2] - point[2]];
    const distance = x * x + z * z + (Math.abs(y) > 2 ? y * y * 0.2 : 0);
    if (distance < nearest) [nearest, found] = [distance, light];
  }
  return found;
};

export const lightAt = (
  point: Vector,
  facing: Vector,
  { ambient: base, changing, lamps }: Lighting,
): Rgb => {
  const ambient = changing ? ambientAt(changing, point) : base;
  const open = 0.82 + 0.18 * facing[1];
  let [red, green, blue] = [ambient[0] * open, ambient[1] * open, ambient[2] * open];
  for (const { position, tint, power } of lamps) {
    const x = position[0] - point[0];
    const y = position[1] - point[1];
    const z = position[2] - point[2];
    const distance = Math.sqrt(x * x + y * y + z * z) || 1e-3;
    const down = Math.max(0, y / distance);
    const aligned = (x * facing[0] + y * facing[1] + z * facing[2]) / distance;
    const direct = Math.max(0, aligned) * (0.3 + 0.7 * down);
    const bounced = 0.2 + 0.16 * Math.max(0, -facing[1]);
    const near = (distance / 2.5) ** 2;
    const strength =
      power * ((3.1 * direct) / (1 + near * near) + bounced / (1 + (distance / 2.2) ** 2));
    red += tint[0] * strength;
    green += tint[1] * strength;
    blue += tint[2] * strength;
  }
  return [1 - Math.exp(-red), 1 - Math.exp(-green), 1 - Math.exp(-blue)];
};
