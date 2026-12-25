import type { Player, PlayerView } from "../../domain/types/ghost.js";

export type SharePlayer = (view: PlayerView) => void;

export type ShowPlayer = (player: Player) => void;

export type HidePlayer = (id: string) => void;

export type View = PlayerView;
