import type { Hour, Sun } from "../types/outdoors.js";
import type { Rgb } from "../types/surface.js";

export const SUNS: Readonly<Record<Hour, Sun>> = {
  day: { way: [0.45, 0.62, 0.64], ambient: [0.5, 0.56, 0.6], direct: [0.62, 0.55, 0.38] },
  night: { way: [-0.5, 0.5, 0.7], ambient: [0.2, 0.21, 0.32], direct: [0.12, 0.14, 0.22] },
};

export const HAZE: Readonly<Record<Hour, { readonly color: Rgb; readonly density: number }>> = {
  day: { color: [0.8, 0.89, 0.92], density: 0.0026 },
  night: { color: [0.24, 0.17, 0.27], density: 0.0034 },
};

export const CITY = {
  street: 46,
  block: 24,
  window: 3.2,
  storey: 3.4,
  repeat: 16,
  far: 430,
  details: 80,
} as const;

export const DOME = 900;
