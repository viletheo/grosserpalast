import type { Echo, SentHearing } from "@rabbithxle/shared/scene/sound/types/hearing";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";

export type Passage = {
  readonly gain: number;
  readonly echoes: number;
  readonly tone: number;
  readonly by: Vector | undefined;
  readonly beyond: number;
};

export type Hearing = {
  readonly hear: (hearing: SentHearing) => void;
  readonly echo: () => Echo | undefined;
  readonly passageTo: (place: Vector) => Passage | undefined;
  readonly clear: () => void;
};

export type Room = {
  readonly entry: AudioNode;
  readonly hear: (echo: Echo | undefined) => void;
};
