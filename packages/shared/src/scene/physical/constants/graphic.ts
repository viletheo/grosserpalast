import type { Graphic } from "../types/graphic.js";

export const GRAPHIC: Graphic = {
  parent: null,
  shape: null,
  position: [0, 0, 0],
  turn: [0, 0, 0, 1],
  scale: [1, 1, 1],
  color: "#ffffff",
  material: "paint",
  rough: 0,
  turns: false,
  soft: 0,
  motion: [],
  bends: [],
  turning: null,
  voices: [],
  hum: [],
};
