import type { NameMemory } from "../../domain/ports/name-memory.js";

const KEY = "nickname";

export const createTabNameMemory = (storage: Storage): NameMemory => ({
  read: () => storage.getItem(KEY) ?? "",
  write: (name) => (name === "" ? storage.removeItem(KEY) : storage.setItem(KEY, name)),
});
