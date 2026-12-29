import { useSyncExternalStore } from "react";
import type { ChatMessage } from "../../domain/types/chat.js";
import { playerNameView } from "../views/player-id.js";

export type Line = { readonly key: number; readonly author: string; readonly text: string };
export type Overlay = {
  readonly connected: boolean;
  readonly name: string;
  readonly lines: readonly Line[];
};

const LIMIT = 50;
let state: Overlay = { connected: false, name: "", lines: [] };
let nextKey = 0;
const listeners = new Set<() => void>();

const update = (next: Overlay) => {
  state = next;
  listeners.forEach((listen) => listen());
};

const subscribe = (listen: () => void) => {
  listeners.add(listen);
  return () => {
    listeners.delete(listen);
  };
};

export const setConnected = (connected: boolean): void => {
  if (state.connected !== connected) update({ ...state, connected });
};

export const setName = (name: string): void => update({ ...state, name });

export const pushLine = ({ text, ...player }: ChatMessage): void => {
  const line = { key: nextKey++, author: playerNameView(player), text };
  update({ ...state, lines: [...state.lines, line].slice(-LIMIT) });
};

export const clearLines = (): void => update({ ...state, lines: [] });

export const useOverlay = (): Overlay => useSyncExternalStore(subscribe, () => state);
