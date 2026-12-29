import type { Texture } from "@rabbithxle/shared/scene/sound/types/voice";
import { SOUNDS } from "../catalogs/sounds.js";
import { SYNTH, TEXTURES } from "../constants/synth.js";
import { fileOf } from "../rules/sound-set.js";
import { textureOf, thinned } from "../rules/texture.js";
import { nameOf } from "../rules/voice.js";
import type { Library, LoadTake } from "../types/synth.js";

export const createLibrary = (
  context: BaseAudioContext,
  load: LoadTake,
  onError: (error: unknown) => void,
  later: (run: () => void) => void = (run) => void setTimeout(run, SYNTH.between),
): Library & { readonly ready: Promise<void> } => {
  const takes = new Map<string, AudioBuffer>();
  const textures = new Map<string, AudioBuffer>();
  const wanted = new Map<string, Texture>();
  const keyOf = (sound: number, take: number): string => `${sound}-${take}`;

  const loadAll = async () => {
    const all = SOUNDS.list().flatMap(({ id, path, entry }) =>
      Array.from({ length: entry.takes }, (_, take) => ({ id, take, file: fileOf(path, take) })),
    );
    await Promise.all(
      all.map(({ id, take, file }) =>
        load(file)
          .then((data) => context.decodeAudioData(data))
          .then((buffer) => void takes.set(keyOf(id, take), buffer))
          .catch(onError),
      ),
    );
  };

  const make = (own: Texture) => {
    const samplesOf = (sound: number) => takes.get(keyOf(sound, 0))?.getChannelData(0);
    const one = samplesOf(own.sound);
    const other = own.other === null ? [] : samplesOf(own.other);
    if (!one || !other) return;
    const by = Math.round(context.sampleRate / TEXTURES[own.way].rate);
    const rate = context.sampleRate / by;
    const samples = textureOf(own.way, thinned(one, by), thinned(other, by), rate, own.sound);
    const buffer = context.createBuffer(1, samples.length, rate);
    buffer.getChannelData(0).set(samples);
    textures.set(nameOf(own), buffer);
  };

  const makeNext = () => {
    const [first] = wanted;
    if (!first) return;
    make(first[1]);
    wanted.delete(first[0]);
    if (wanted.size > 0) later(makeNext);
  };

  const ask = (own: Texture) => {
    if (wanted.size === 0) later(makeNext);
    wanted.set(nameOf(own), own);
  };

  return {
    ready: loadAll(),
    take: (sound, take) => takes.get(keyOf(sound, take)),
    texture(own) {
      const known = textures.get(nameOf(own));
      if (!known) ask(own);
      return known;
    },
  };
};
