import { solidOf, trianglesNear } from "@rabbithxle/shared/scene/physical/rules/collider";
import { surfacesOf } from "@rabbithxle/shared/scene/physical/rules/block";
import type { SentAtom } from "@rabbithxle/shared/scene/physical/types/block";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import { PLAYER } from "../src/domain/constants/player.js";
import type { Shape, Triangle } from "../src/domain/types/player.js";

const PLAIN = { part: "plain", color: [0.5, 0.5, 0.5], scale: 1 };

export const roomOf = (length: number, rise: number, isStepped: boolean) => {
  const count = Math.round(length / 0.5);
  const steps = Array.from({ length: count + 1 }, (_, index) => index / count);
  const spots = steps.map((share) => ({ on: [0, share * rise, share * length, 0] }));
  const stops = spots.map((point, index) => ({ point, left: 2, right: 2, along: index * 0.5 }));
  const hall: SentAtom = [
    "hall",
    0,
    { stops, first: 0, last: count },
    {
      floor: PLAIN,
      trail: null,
      stripe: null,
      ceiling: PLAIN,
      panels: 1,
      wall: { look: PLAIN, height: 3, trims: false, barrier: null },
      isStepped,
    },
  ];
  const flight: SentAtom = [
    "flight",
    0,
    spots,
    spots.map(() => [2, 2]),
    PLAIN,
    [1, 1, 0],
    [0.2, 0.2, 0.2],
  ];
  const surfaces = surfacesOf({
    key: "room",
    atoms: isStepped ? [hall, flight] : [hall],
    shared: [],
    lamps: [],
    lights: [[]],
    ambient: [1, 1, 1],
    changing: [],
  });
  const solid = solidOf(surfaces);
  return ([x, y, z]: Vector, { radius }: Shape): readonly Triangle[] => {
    const reach = radius + 0.25;
    return trianglesNear(
      solid,
      [x - reach, y - 0.6, z - reach],
      [x + reach, y + PLAYER.height + 0.6, z + reach],
    );
  };
};

export const ROOMS = {
  corridor: roomOf(8, 0, false),
  stairsUp: roomOf(8, 4, true),
  stairsDown: roomOf(8, -4, true),
  ramp: roomOf(10, 3, false),
};
