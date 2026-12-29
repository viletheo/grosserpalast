import { soundSet, taken } from "../factories/sound-set.js";

export const cloth = soundSet({
  hard: 0.1,
  loud: 0.4,
  soaks: [0.3, 0.65],
  stops: 3,
  struck: taken(3),
});
