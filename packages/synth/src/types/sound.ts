export type Taken = {
  readonly takes: number;
  readonly lead: number;
};

export type OwnSounds = {
  readonly born?: Taken;
  readonly air?: Taken;
  readonly stretched?: Taken;
  readonly split?: Taken;
  readonly burst?: Taken;
  readonly gone?: Taken;
};

export type SoundSet = OwnSounds & {
  readonly struck: Taken;
  readonly hard: number;
  readonly loud: number;
  readonly soaks: readonly [low: number, high: number];
  readonly stops: number;
};
