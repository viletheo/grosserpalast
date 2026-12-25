import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import type { Triangle } from "../types/player.js";

export type Obstacles = {
  isEmpty(): boolean;
  near(low: Vector, high: Vector): readonly Triangle[];
};
