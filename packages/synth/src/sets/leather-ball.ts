import { soundSet, taken } from "../factories/sound-set.js";

export const leatherBall = soundSet({
  hard: 0.3,
  loud: 0.9,
  soaks: [0.15, 0.3],
  stops: 6,
  struck: taken(5),
  born: taken(2, 0),
  air: taken(1, 0),
  stretched: taken(3, 0),
  split: taken(3),
  burst: taken(2),
  gone: taken(2, 0),
});
