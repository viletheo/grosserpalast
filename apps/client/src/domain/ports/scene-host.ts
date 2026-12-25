import type { PlayerView } from "../types/ghost.js";

export type SceneHost = {
  join(): Promise<void>;
  move(view: PlayerView): Promise<void>;
  say(text: string): Promise<void>;
};
