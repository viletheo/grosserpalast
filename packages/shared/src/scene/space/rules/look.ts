import type { Eyes, Look } from "../types/look.js";
import type { Vector } from "../types/vector.js";
import { add } from "./vector.js";

export const wayOf = ({ turn, tilt }: Look): Vector => [
  Math.sin(turn) * Math.cos(tilt),
  -Math.sin(tilt),
  Math.cos(turn) * Math.cos(tilt),
];

export const aheadOf = (eyes: Eyes, far: number): Vector => add(eyes.position, wayOf(eyes), far);
