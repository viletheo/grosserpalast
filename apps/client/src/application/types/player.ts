import type { SentShift } from "@rabbithxle/shared/scene/physical/types/block";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import type { Intent } from "../../domain/types/player.js";

export type MovePlayer = (intent: Intent, seconds: number) => Vector | undefined;

export type FreePlayer = () => void;

export type PlacePlayer = (position: Vector) => void;

export type ShiftPlayer = (shift: SentShift) => Vector | undefined;
