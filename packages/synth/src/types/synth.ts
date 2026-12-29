import type { SentHearing } from "@rabbithxle/shared/scene/sound/types/hearing";
import type { Hum, Texture, Voice } from "@rabbithxle/shared/scene/sound/types/voice";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";

export type Library = {
  readonly take: (sound: number, take: number) => AudioBuffer | undefined;
  readonly texture: (texture: Texture) => AudioBuffer | undefined;
};

export type LoadTake = (path: string) => Promise<ArrayBuffer>;

export type SecondsOf = (moment: number) => number;

export type Emitter = {
  readonly strike: (voice: Voice, seconds: number) => () => void;
  readonly hum: (keys: Hum, secondsOf: SecondsOf) => void;
  readonly move: (place: Vector) => void;
  readonly isQuiet: () => boolean;
  readonly end: () => void;
};

export type Synth = {
  readonly emit: () => Emitter;
  readonly listen: (place: Vector, ahead: Vector, up: Vector) => void;
  readonly hear: (hearing: SentHearing) => void;
  readonly forget: () => void;
};
