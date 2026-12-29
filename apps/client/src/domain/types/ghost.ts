import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";

export type PlayerView = {
  readonly position: Vector;
  readonly turn: number;
  readonly tilt: number;
};

export type Player = PlayerView & {
  readonly id: string;
  readonly name?: string | undefined;
};
