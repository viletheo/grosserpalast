import type { OBJECTS } from "../constants/atoms/objects.js";
import type { BACKDROPS } from "../constants/atoms/backdrops.js";
import type { PARTS } from "../constants/atoms/parts.js";

export type ObjectName = keyof typeof OBJECTS;

export type PartName = keyof typeof PARTS;

export type AtomName = ObjectName | PartName;

export type ArgsByName = {
  readonly [Name in ObjectName]: Parameters<(typeof OBJECTS)[Name]>;
} & {
  readonly [Name in PartName]: Parameters<(typeof PARTS)[Name]>;
};

export type AtomArgs<Name extends AtomName> = ArgsByName[Name];

export type AtomOf<Name extends AtomName> = {
  readonly name: Name;
  readonly args: AtomArgs<Name>;
};

export type Atom = { [Name in AtomName]: AtomOf<Name> }[AtomName];

export type BackdropName = keyof typeof BACKDROPS;

export type BackdropAtom = {
  [Name in BackdropName]: {
    readonly name: Name;
    readonly args: Parameters<(typeof BACKDROPS)[Name]>;
  };
}[BackdropName];
