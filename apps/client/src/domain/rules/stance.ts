import { add } from "@rabbithxle/shared/scene/space/rules/vector";
import { shifted } from "@rabbithxle/shared/scene/physical/rules/place";
import type { SentShift } from "@rabbithxle/shared/scene/physical/types/block";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import { PLAYER } from "../constants/player.js";
import type { Intent, Stance, Triangle } from "../types/player.js";
import { advance } from "./capsule.js";

export const eyesOf = ({ body, level }: Stance): Vector => {
  const [x, , z] = body.position;
  return [x, level + PLAYER.eyes, z];
};

export const standAt = ([x, y, z]: Vector): Stance => {
  const level = y - PLAYER.eyes;
  return { body: { position: [x, level, z], velocity: [0, 0, 0], grounded: false }, level };
};

export const shiftStance = ({ body, level }: Stance, shift: SentShift): Stance => {
  const [x, , z] = body.velocity;
  const [c, s] = [Math.cos(shift[3]), Math.sin(shift[3])];
  return {
    body: {
      ...body,
      position: shifted(shift, body.position),
      velocity: [x * c + z * s, body.velocity[1], z * c - x * s],
    },
    level: level + shift[1],
  };
};

export const isFallen = ({ body }: Stance): boolean => body.position[1] < PLAYER.abyss - 1;

export const step = (
  { body: start, level }: Stance,
  intent: Intent,
  seconds: number,
  near: (low: Vector, high: Vector) => readonly Triangle[],
): Stance => {
  const time = Math.min(PLAYER.longest, seconds);
  const ticks = Math.max(1, Math.ceil(time / PLAYER.tick));
  const { reach, height } = PLAYER;
  const body = Array.from({ length: ticks }).reduce<Stance["body"]>((current) => {
    const low = add(current.position, [-reach, -reach, -reach]);
    const high = add(current.position, [reach, height + reach, reach]);
    return advance(current, intent, near(low, high), time / ticks);
  }, start);
  return {
    body,
    level: body.grounded
      ? level + (body.position[1] - level) * (1 - Math.exp(-PLAYER.settle * time))
      : body.position[1],
  };
};
