import type { LoadTake } from "@rabbithxle/synth/types/synth";
import { MissingSoundError } from "../errors/sound.js";

const FILES: Readonly<Record<string, string>> = import.meta.glob(
  "../../../../../packages/synth/assets/*/*.flac",
  { query: "?url", import: "default", eager: true },
);

const URLS = new Map(
  Object.entries(FILES).map(([path, url]) => [path.split("/").slice(-2).join("/").replace(".flac", ""), url]),
);

export const loadSoundFile: LoadTake = async (path) => {
  const url = URLS.get(path);
  if (!url) throw new MissingSoundError(path);
  const response = await fetch(url);
  if (!response.ok) throw new MissingSoundError(path);
  return response.arrayBuffer();
};
