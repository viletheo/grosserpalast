import type { Hum, RubbedVoice, StruckVoice } from "@rabbithxle/shared/scene/sound/types/voice";
import { add } from "@rabbithxle/shared/scene/space/rules/vector";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import { SOUNDS } from "../catalogs/sounds.js";
import { ECHO, SYNTH } from "../constants/synth.js";
import { humAt, nameOf } from "../rules/voice.js";
import type { Passage } from "../types/hearing.js";
import { createHearing } from "./hearing.js";
import { createRoom } from "./room.js";
import type { Emitter, Library, SecondsOf, Synth } from "../types/synth.js";

type Loop = {
  readonly source: AudioBufferSourceNode;
  readonly tone: BiquadFilterNode;
  readonly level: GainNode;
  until: number;
};

type Played = {
  readonly sources: readonly { readonly source: AudioBufferSourceNode; readonly since: number }[];
  readonly exit: AudioNode;
  readonly lead: number;
  readonly long: number;
  readonly loops: boolean;
};

const placeOn = (own: PannerNode | AudioListener, [x, y, z]: Vector) => {
  [own.positionX.value, own.positionY.value, own.positionZ.value] = [x, y, -z];
};

const farBetween = (one: Vector, other: Vector): number =>
  Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);

const OPEN: Passage = { gain: 1, echoes: 1, tone: SYNTH.clearest, by: undefined, beyond: 0 };

const thinned = (far: number): number => Math.exp(-far / ECHO.thins);

const seenFrom = (ears: Vector, to: Vector, passage: Passage | undefined): Vector => {
  const { by, beyond } = passage ?? OPEN;
  if (!by) return to;
  const far = farBetween(ears, by) || 1;
  return add(by, add(by, ears, -1), beyond / far);
};

export const createSynth = (context: BaseAudioContext, library: Library): Synth => {
  const limiter = new DynamicsCompressorNode(context, {
    threshold: -9,
    knee: 6,
    ratio: 12,
    attack: 0.002,
    release: 0.12,
  });
  const volume = new GainNode(context, { gain: SYNTH.volume });
  volume.connect(limiter).connect(context.destination);
  const hearing = createHearing();
  const room = createRoom(context, volume);
  let ears: Vector = [0, 0, 0];
  let playing = 0;

  const least = (): number => SYNTH.unheard * 2 ** (playing / SYNTH.crowd);

  const filterOf = (frequency: number) =>
    new BiquadFilterNode(context, {
      type: "lowpass",
      frequency: Math.min(frequency, context.sampleRate / 2),
      Q: SYNTH.sharpness,
    });

  const emit = (): Emitter => {
    const panner = new PannerNode(context, {
      panningModel: "equalpower",
      distanceModel: "inverse",
      refDistance: SYNTH.near,
      rolloffFactor: SYNTH.fades,
    });
    const air = filterOf(SYNTH.clearest);
    const [straight, echoed] = [new GainNode(context), new GainNode(context)];
    air.connect(straight).connect(panner).connect(volume);
    air.connect(echoed).connect(room.entry);
    const loops = new Map<string, Loop>();
    const goals = new Map<AudioParam, number>();
    let place: Vector | undefined;
    let passage: Passage | undefined;
    let [shift, moved]: [Vector, number] = [[0, 0, 0], 0];
    let busy = 0;

    const farOf = (): number => (place ? farBetween(ears, place) : 0);

    const reaches = (): number => {
      const { gain, echoes } = passage ?? OPEN;
      const fades = SYNTH.near / (SYNTH.near + SYNTH.fades * Math.max(0, farOf() - SYNTH.near));
      return gain * fades + echoes * (hearing.echo()?.gain ?? 0) * thinned(farOf());
    };

    const turnTo = (param: AudioParam, value: number, isFirst: boolean) => {
      const goal = goals.get(param) ?? Infinity;
      if (Math.abs(value - goal) <= goal * SYNTH.opens && goal < Infinity) return;
      goals.set(param, value);
      if (isFirst) param.value = value;
      else param.setTargetAtTime(value, context.currentTime, SYNTH.glides);
    };

    const rubbed = (voice: RubbedVoice): Played | undefined => {
      const buffer = library.texture(voice);
      if (!buffer) return undefined;
      const source = new AudioBufferSourceNode(context, {
        buffer,
        loop: true,
        playbackRate: voice.pace,
      });
      const since = spotOf(voice.at, buffer);
      return { sources: [{ source, since }], exit: source, lead: 0, long: voice.long / 1000, loops: true };
    };

    const struck = (voice: StruckVoice): Played | undefined => {
      const { sound, take, pace, ring } = voice;
      const colors = voice.gain * reaches() < least() * SYNTH.detail ? [] : voice.colors;
      const { takes, lead } = SOUNDS.find(sound);
      const [first, share] = [Math.floor(take) % takes, take % 1];
      const parts = [
        { buffer: library.take(sound, first), gain: Math.cos((share * Math.PI) / 2) },
        { buffer: library.take(sound, (first + 1) % takes), gain: Math.sin((share * Math.PI) / 2) },
      ];
      const mix = new GainNode(context);
      let long = 0;
      const sources = parts.flatMap(({ buffer, gain }) => {
        if (!buffer || gain < SYNTH.faint) return [];
        const source = new AudioBufferSourceNode(context, { buffer, playbackRate: pace });
        source.connect(new GainNode(context, { gain })).connect(mix);
        long = Math.max(long, buffer.duration / pace);
        return [{ source, since: 0 }];
      });
      if (sources.length === 0) return undefined;
      const exit = colors.reduce<AudioNode>(
        (before, [frequency, gain]) =>
          before.connect(
            new BiquadFilterNode(context, { type: "peaking", frequency, gain, Q: SYNTH.narrow }),
          ),
        mix,
      );
      const starts = lead / 1000 / pace;
      const fades = starts + SYNTH.attack + ring * SYNTH.rings * SYNTH.fallen;
      return { sources, exit, lead: starts, long: Math.min(long, fades), loops: false };
    };

    const move = (to: Vector) => {
      const [isFirst, now, next] = [!place, context.currentTime, hearing.passageTo(to)];
      const seen = seenFrom(ears, to, next);
      if (place && next !== passage) shift = add(place, seen, -1);
      const left = Math.exp((moved - now) / SYNTH.glides);
      shift = [shift[0] * left, shift[1] * left, shift[2] * left];
      [passage, moved] = [next, now];
      const at = add(seen, shift);
      if (!place || farBetween(place, at) > SYNTH.moves) {
        place = at;
        placeOn(panner, at);
      }
      const { gain, echoes, tone } = passage ?? OPEN;
      const clear = Math.min(tone, SYNTH.clearest / (1 + farOf() / SYNTH.air));
      const { value } = air.frequency;
      if (Math.abs(clear - value) > value * SYNTH.opens) {
        air.frequency.value = isFirst ? clear : clear + (value - clear) * left;
      }
      turnTo(straight.gain, gain, isFirst);
      turnTo(echoed.gain, echoes * thinned(farOf()), isFirst);
    };

    const stop = (name: string, loop: Loop, at: number) => {
      loop.source.stop(at);
      loops.delete(name);
    };

    return {
      strike(voice, seconds) {
        const now = context.currentTime;
        if (voice.gain * reaches() < least()) return () => undefined;
        const played = "way" in voice ? rubbed(voice) : struck(voice);
        if (!played) return () => undefined;
        const { sources, exit, lead, long, loops: isLoop } = played;
        const heard = seconds + farOf() / SYNTH.sound - lead;
        const late = Math.max(0, now - heard);
        if (late >= long) return () => undefined;
        const level = new GainNode(context, { gain: 0 });
        const [begins, ends] = [Math.max(now, heard), Math.max(now, heard) + long - late];
        exit.connect(filterOf(voice.tone)).connect(level).connect(air);
        level.gain.setValueAtTime(isLoop ? 0 : voice.gain, begins);
        if ("way" in voice) {
          level.gain.linearRampToValueAtTime(voice.gain, begins + SYNTH.attack);
          level.gain.linearRampToValueAtTime(0, Math.max(ends, begins + SYNTH.attack * 2));
        } else {
          level.gain.setTargetAtTime(0, begins + lead + SYNTH.attack, voice.ring * SYNTH.rings);
        }
        const [first] = sources;
        sources.forEach(({ source, since }) => {
          source.start(begins, since + late * voice.pace);
          source.stop(ends + SYNTH.release);
        });
        busy += 1;
        playing += 1;
        first?.source.addEventListener("ended", () => {
          busy -= 1;
          playing -= 1;
          exit.disconnect();
          level.disconnect();
        });
        return () => {
          level.gain.cancelScheduledValues(context.currentTime);
          level.gain.setTargetAtTime(0, context.currentTime, SYNTH.release / 3);
          sources.forEach(({ source }) => source.stop(context.currentTime + SYNTH.release));
        };
      },

      hum(keys, secondsOf) {
        const now = context.currentTime;
        const last = keys.at(-1);
        const until = last ? secondsOf(last.at) : now;
        const wanted = new Map(
          keys.filter(({ gain }) => gain > 0).map((key) => [nameOf(key), key] as const),
        );
        [...loops].forEach(([name, loop]) => {
          if (wanted.has(name) && until > now) return;
          loop.level.gain.cancelScheduledValues(now);
          loop.level.gain.setTargetAtTime(0, now, SYNTH.release);
          stop(name, loop, now + SYNTH.tail);
        });
        if (until <= now) return;
        wanted.forEach((texture, name) => {
          const buffer = library.texture(texture);
          if (!buffer) return;
          const make = (): Loop => {
            const source = new AudioBufferSourceNode(context, { buffer, loop: true });
            const [tone, level] = [filterOf(SYNTH.clearest), new GainNode(context, { gain: 0 })];
            tone.frequency.automationRate = "k-rate";
            source.connect(tone).connect(level).connect(air);
            source.start(now, spotOf(texture.at, buffer));
            source.addEventListener("ended", () => level.disconnect());
            return { source, tone, level, until };
          };
          const loop = loops.get(name) ?? make();
          loops.set(name, loop);
          loop.until = until + SYNTH.tail;
          const params = [
            ["gain", loop.level.gain],
            ["pace", loop.source.playbackRate],
            ["tone", loop.tone.frequency],
          ] as const;
          const ahead = keys.filter(({ at }) => secondsOf(at) > now + SYNTH.soon);
          const start = humAt(keys, name, momentAt(keys, secondsOf, now + SYNTH.soon));
          params.forEach(([part, param]) => {
            param.cancelScheduledValues(now);
            param.setTargetAtTime(start[part], now, SYNTH.soon / 3);
            param.setValueAtTime(start[part], now + SYNTH.soon);
            ahead.forEach((key) => {
              param.linearRampToValueAtTime(humAt(keys, name, key.at)[part], secondsOf(key.at));
            });
          });
          const quiet = Math.max(until, now + SYNTH.soon) + SYNTH.release;
          loop.level.gain.linearRampToValueAtTime(0, quiet);
        });
      },

      move,

      isQuiet() {
        [...loops].forEach(([name, loop]) => {
          if (loop.until < context.currentTime) stop(name, loop, context.currentTime);
        });
        return busy === 0 && loops.size === 0;
      },

      end() {
        [...loops].forEach(([name, loop]) => stop(name, loop, context.currentTime));
        panner.disconnect();
        echoed.disconnect();
      },
    };
  };

  return {
    emit,
    hear(sent) {
      hearing.hear(sent);
      room.hear(hearing.echo());
    },
    forget() {
      hearing.clear();
      room.hear(undefined);
    },
    listen(at, ahead, up) {
      ears = at;
      const { listener } = context;
      if (!listener.positionX) {
        listener.setPosition(at[0], at[1], -at[2]);
        listener.setOrientation(ahead[0], ahead[1], -ahead[2], up[0], up[1], -up[2]);
        return;
      }
      placeOn(listener, at);
      [listener.forwardX.value, listener.forwardY.value, listener.forwardZ.value] = [ahead[0], ahead[1], -ahead[2]];
      [listener.upX.value, listener.upY.value, listener.upZ.value] = [up[0], up[1], -up[2]];
    },
  };
};

const spotOf = (at: number, buffer: AudioBuffer): number => (at / 1000) % buffer.duration;

const momentAt = (keys: Hum, secondsOf: SecondsOf, seconds: number): number => {
  const [first] = keys;
  return first ? first.at + (seconds - secondsOf(first.at)) * 1000 : 0;
};
