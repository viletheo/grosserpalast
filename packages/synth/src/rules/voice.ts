import type {
  Heard,
  Hum,
  HumKey,
  Texture,
  Voice,
} from "@rabbithxle/shared/scene/sound/types/voice";

const NEAR = 40;

export const nameOf = ({ way, sound, other }: Texture): string => `${way}-${sound}-${other ?? ""}`;

const kindOf = (own: Voice): string => ("way" in own ? nameOf(own) : `${own.sound}`);

export const isSameVoice = (one: Voice, other: Voice): boolean =>
  kindOf(one) === kindOf(other) && Math.abs(one.at - other.at) < NEAR;

const between = (from: number, to: number, share: number): number => from + (to - from) * share;

export const humAt = (keys: Hum, name: string, moment: number): Heard => {
  const next = keys.findIndex(({ at }) => at > moment);
  const [from, to] = [keys[next < 0 ? keys.length - 1 : next - 1], keys[next]];
  const gainOf = (key: HumKey): number => (nameOf(key) === name ? key.gain : 0);
  const [own, then] = [from ?? to, to ?? from];
  if (!own || !then) return { gain: 0, pace: 1, tone: 1000 };
  const share = then.at > own.at ? (moment - own.at) / (then.at - own.at) : 1;
  const part = Math.max(0, Math.min(1, share));
  return {
    gain: from ? between(gainOf(own), gainOf(then), part) : 0,
    pace: between(own.pace, then.pace, part),
    tone: between(own.tone, then.tone, part),
  };
};
