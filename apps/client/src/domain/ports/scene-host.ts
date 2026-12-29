import type { SentSignal } from "@rabbithxle/shared/remote/types/remote";
import type { PlayerView } from "../types/ghost.js";

export type SceneHost = {
  join(): Promise<void>;
  move(view: PlayerView): Promise<number>;
  say(text: string): Promise<void>;
  rename(name: string): Promise<void>;
  press(signal: SentSignal): Promise<void>;
};
