import { facades, pads, towers } from "../../rules/outdoors/city.js";
import { land } from "../../rules/outdoors/land.js";

export const BACKDROPS = {
  facades,
  land,
  pads,
  towers,
} as const;
