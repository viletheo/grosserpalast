export type Way = "roll" | "rub" | "air";

export type Heard = {
  readonly gain: number;
  readonly pace: number;
  readonly tone: number;
};

export type Texture = {
  readonly way: Way;
  readonly sound: number;
  readonly other: number | null;
};

type Timed = Heard & { readonly at: number };

export type Color = readonly [hertz: number, decibels: number];

export type StruckVoice = Timed & {
  readonly sound: number;
  readonly take: number;
  readonly ring: number;
  readonly colors: readonly Color[];
};

export type RubbedVoice = Timed & Texture & { readonly long: number };

export type Voice = StruckVoice | RubbedVoice;

export type HumKey = Timed & Texture;

export type Hum = readonly HumKey[];
