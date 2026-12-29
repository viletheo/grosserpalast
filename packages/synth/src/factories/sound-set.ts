import type { SoundSet, Taken } from "../types/sound.js";

export const taken = (takes: number, lead = 6): Taken => ({ takes, lead });

export const soundSet = <const Own extends SoundSet>(own: Own): Own => own;
