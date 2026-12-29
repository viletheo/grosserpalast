export type CatalogId = number;

export type Family = { readonly [name: string]: object };

export type Shelves = { readonly [name: string]: Family };

export type EntryOf<Own extends Shelves> = {
  [Name in keyof Own]: Own[Name][keyof Own[Name]];
}[keyof Own];

export type Listed<Entry> = {
  readonly id: CatalogId;
  readonly path: string;
  readonly entry: Entry;
};

export type Catalog<Entry> = {
  readonly idOf: (entry: Entry) => CatalogId;
  readonly find: (id: CatalogId) => Entry;
  readonly list: () => readonly Listed<Entry>[];
};
