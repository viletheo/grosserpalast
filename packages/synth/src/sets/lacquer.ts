import { soundSet, taken } from "../factories/sound-set.js";

export const lacquer = soundSet({
  hard: 1,
  loud: 0.65,
  soaks: [0.08, 0.1],
  stops: 20,
  struck: taken(3),
});
