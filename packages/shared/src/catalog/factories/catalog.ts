import {
  RepeatedEntryError,
  RepeatedIdError,
  UnknownIdError,
  UnlistedEntryError,
} from "../errors/catalog.js";
import { identityOf } from "../rules/identity.js";
import type { Catalog, CatalogId, EntryOf, Listed, Shelves } from "../types/catalog.js";

export const createCatalog = <const Own extends Shelves>(shelves: Own): Catalog<EntryOf<Own>> => {
  type Entry = EntryOf<Own>;
  const byId = new Map<CatalogId, Listed<Entry>>();
  const byEntry = new Map<Entry, Listed<Entry>>();
  Object.entries(shelves).forEach(([family, entries]) =>
    Object.entries(entries).forEach(([name, own]) => {
      const entry = own as Entry;
      const path = `${family}/${name}`;
      const listed = { id: identityOf(path), path, entry };
      const [same, twin] = [byId.get(listed.id), byEntry.get(entry)];
      if (same) throw new RepeatedIdError(same.path, path);
      if (twin) throw new RepeatedEntryError(twin.path, path);
      byId.set(listed.id, listed);
      byEntry.set(entry, listed);
    }),
  );
  return {
    idOf(entry) {
      const listed = byEntry.get(entry);
      if (!listed) throw new UnlistedEntryError();
      return listed.id;
    },
    find(id) {
      const listed = byId.get(id);
      if (!listed) throw new UnknownIdError(id);
      return listed.entry;
    },
    list: () => [...byId.values()],
  };
};
