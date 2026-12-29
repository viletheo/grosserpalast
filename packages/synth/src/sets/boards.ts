import { soundSet, taken } from "../factories/sound-set.js";

export const boards = soundSet({
  hard: 0.8,
  loud: 0.8,
  soaks: [0.14, 0.16],
  stops: 32,
  struck: taken(5),
});
