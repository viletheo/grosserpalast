import type { Graphic, SentChange, SentGraphic } from "@rabbithxle/shared/scene/physical/types/graphic";

export type Layer = {
  readonly since: number;
  readonly patches: ReadonlyMap<number, SentGraphic>;
  readonly gone: readonly number[];
};

export type Preview = {
  readonly graphic: readonly SentGraphic[];
  readonly gone: readonly number[];
};

export type Touched = {
  readonly tops: readonly number[];
  readonly gone: readonly number[];
};

export type ShownScene = {
  readonly graphics: ReadonlyMap<number, Graphic>;
  readonly topOf: (id: number) => number;
  readonly familyOf: (top: number) => readonly number[];
  readonly change: (sent: Omit<SentChange, "at">, moment: number) => Touched;
  readonly preview: (id: number, own: Preview, at: number, moment: number) => Touched;
  readonly expire: (moment: number) => Touched | undefined;
  readonly clear: () => void;
};
