import type { Look, Rgb } from "../types/surface.js";

export const IRON: Rgb = [0.16, 0.21, 0.24];
export const BRONZE: Rgb = [0.84, 0.58, 0.29];
export const IVORY: Rgb = [0.95, 0.88, 0.68];
export const FROST: Rgb = [0.92, 0.96, 1];
export const AMBER: Rgb = [1, 0.74, 0.37];
export const GLASS: Rgb = [0.19, 0.4, 0.5];
export const OAK: Look = { part: "wood", color: [0.68, 0.4, 0.23], scale: 1.2 };
export const STEEL: Look = { part: "sheetMetal", color: [0.54, 0.64, 0.67], scale: 1.6 };
export const SNOW: Look = { part: "powder", color: FROST, scale: 2 };
export const SPRUCE: Rgb = [0.12, 0.29, 0.26];
export const STONE: Look = { part: "bedrock", color: [0.61, 0.62, 0.57], scale: 3 };
export const SILT: Rgb = [0.76, 0.64, 0.41];
export const WATER: Rgb = [0.14, 0.68, 0.67];
