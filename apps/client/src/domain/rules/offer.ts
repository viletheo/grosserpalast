import type { SentOffer, SentPush } from "@rabbithxle/shared/remote/types/remote";
import { aheadOf, wayOf } from "@rabbithxle/shared/scene/space/rules/look";
import { add } from "@rabbithxle/shared/scene/space/rules/vector";
import type { Eyes } from "@rabbithxle/shared/scene/space/types/look";
import type { Motion, MotionKey } from "@rabbithxle/shared/scene/space/types/motion";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";

const STILL: Vector = [0, 0, 0];

export const shareOf = ({ long }: SentPush, held: number): number =>
  Math.min(1, Math.max(0, held / long));

const paceOf = (push: SentPush, held: number): number => {
  const [least, most] = push.paces;
  return least + (most - least) * shareOf(push, held);
};

type Weights = readonly [from: number, leaves: number, to: number, arrives: number];

const weighed = ({ position, leaves }: MotionKey, other: MotionKey, weights: Weights): Vector =>
  [position, leaves, other.position, other.arrives].reduce<Vector>(
    (sum, own, index) => add(sum, own, weights[index]),
    STILL,
  );

const cutAt = (one: MotionKey, other: MotionKey, at: number): MotionKey => {
  const seconds = (other.at - one.at) / 1000;
  const t = (at - one.at) / (other.at - one.at);
  const [square, cube] = [t * t, t * t * t];
  const place = [2 * cube - 3 * square + 1, (cube - 2 * square + t) * seconds, 3 * square - 2 * cube, (cube - square) * seconds] as const;
  const bend = (6 * square - 6 * t) / seconds;
  const pace = [bend, 3 * square - 4 * t + 1, -bend, 3 * square - 2 * t] as const;
  return {
    ...other,
    at,
    position: weighed(one, other, place),
    arrives: weighed(one, other, pace),
    leaves: STILL,
  };
};

const endedAt = (motion: Motion, at: number): Motion => {
  const index = motion.findIndex((key) => key.at >= at);
  const [one, other] = [motion[index - 1], motion[index]];
  if (!one || !other) return motion;
  return [...motion.slice(0, index), cutAt(one, other, at)];
};

const pushed = (motion: Motion, way: Vector, pace: number, from: number): Motion =>
  motion.map((key) => {
    if (key.at < from) return key;
    return {
      ...key,
      position: add(key.position, way, (pace * (key.at - from)) / 1000),
      arrives: key.at > from ? add(key.arrives, way, pace) : key.arrives,
      leaves: add(key.leaves, way, pace),
    };
  });

export const placedBefore = (offer: SentOffer, eyes: Eyes | undefined, held: number): SentOffer => {
  const { room, push } = offer;
  if (!room || !eyes) return offer;
  const [at, way] = [aheadOf(eyes, room.ahead), wayOf(eyes)];
  const pace = push ? paceOf(push, held) : 0;
  const from = push?.from ?? 0;
  const until = pace > 0 ? from + ((room.clear - room.ahead) / pace) * 1000 : Infinity;
  return {
    ...offer,
    graphic: offer.graphic.map(({ motion, ...own }) => ({
      ...own,
      ...(motion && {
        motion: endedAt(pushed(motion, way, pace, from), until).map((key) => ({
          ...key,
          position: add(at, key.position),
        })),
      }),
    })),
  };
};
