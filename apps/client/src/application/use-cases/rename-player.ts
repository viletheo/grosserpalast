import type { NameMemory } from "../../domain/ports/name-memory.js";
import type { SceneHost } from "../../domain/ports/scene-host.js";
import type { Profile } from "../types/profile.js";

export const createProfile = (host: Pick<SceneHost, "rename">, memory: NameMemory): Profile => ({
  async rename(name) {
    await host.rename(name);
    memory.write(name);
  },
  async repeat() {
    const name = memory.read();
    if (name !== "") await host.rename(name);
  },
});
