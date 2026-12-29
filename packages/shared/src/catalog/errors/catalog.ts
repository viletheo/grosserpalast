export class RepeatedIdError extends Error {
  constructor(one: string, other: string) {
    super(`${one} and ${other} have the same identifier: move or rename one of them`);
    this.name = "RepeatedIdError";
  }
}

export class RepeatedEntryError extends Error {
  constructor(one: string, other: string) {
    super(`${one} and ${other} are the same entry`);
    this.name = "RepeatedEntryError";
  }
}

export class UnlistedEntryError extends Error {
  constructor() {
    super("The entry is not in the catalog: export it from its family");
    this.name = "UnlistedEntryError";
  }
}

export class UnknownIdError extends Error {
  constructor(id: number) {
    super(`Nothing in the catalog has the identifier ${id}`);
    this.name = "UnknownIdError";
  }
}
