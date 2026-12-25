import type { Vector } from "../../space/types/vector.js";
import type { SentPlace } from "./block.js";
import type { BuiltBackdrop, BuiltBlock, Triangle } from "./mesh.js";

export type GameWorld = {
  readonly addBlock: (block: BuiltBlock) => void;
  readonly addBackdrop: (backdrop: BuiltBackdrop) => void;
  readonly has: (key: string) => boolean;
  readonly keep: (keys: ReadonlySet<string>) => void;
  readonly show: (place: SentPlace) => void;
  readonly look: (eyes: Vector) => void;
  readonly isEmpty: () => boolean;
  readonly near: (low: Vector, high: Vector) => Triangle[];
  readonly dispose: () => void;
};
