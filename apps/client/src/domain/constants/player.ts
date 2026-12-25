import { PLAYER_LIMITS } from "@rabbithxle/shared/domain/constants/player";

export const PLAYER = {
  ...PLAYER_LIMITS,
  radius: 0.25,
  height: 1.4,
  walk: 4,
  jump: 6,
  gravity: 18,
  fastest: 20,
  step: 0.5,
  stride: 0.1,
  reach: 0.6,
  grip: 12,
  drift: 2.5,
  slope: 0.6,
  settle: 14,
  tick: 1 / 60,
  longest: 0.1,
} as const;
