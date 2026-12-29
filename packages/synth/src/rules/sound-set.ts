import type { SoundSet, Taken } from "../types/sound.js";

export const takensOf = (own: SoundSet): Readonly<Record<string, Taken>> => {
  const { hard: _hard, loud: _loud, soaks: _soaks, stops: _stops, ...sounds } = own;
  return Object.fromEntries(
    Object.entries(sounds).flatMap(([name, taken]) => (taken ? [[name, taken] as const] : [])),
  );
};

export const fileOf = (path: string, take: number): string =>
  `${path.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}-${take + 1}`;
