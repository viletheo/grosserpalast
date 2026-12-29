import { soundSet, taken } from "../factories/sound-set.js";

export const timber = soundSet({
  hard: 0.75,
  loud: 0.7,
  soaks: [0.16, 0.18],
  stops: 22,
  struck: taken(3),
});
