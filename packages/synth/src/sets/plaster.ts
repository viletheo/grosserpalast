import { soundSet, taken } from "../factories/sound-set.js";

export const plaster = soundSet({
  hard: 0.9,
  loud: 0.5,
  soaks: [0.17, 0.22],
  stops: 38,
  struck: taken(3),
});
