import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import type { Scene } from "@babylonjs/core/scene.js";
import type { Graphic } from "@rabbithxle/shared/scene/physical/types/graphic";
import type { Voice } from "@rabbithxle/shared/scene/sound/types/voice";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import { isSameVoice } from "@rabbithxle/synth/rules/voice";
import type { Emitter, Synth } from "@rabbithxle/synth/types/synth";
import type { HearPlace } from "../../application/types/hearing.js";
import type { ShownScene } from "../../application/types/entities.js";
import { SOUNDS } from "../constants/sounds.js";

export type Sounds = {
  readonly update: () => void;
  readonly clear: () => void;
  readonly hear: HearPlace;
};

type Heard = { readonly voice: Voice; readonly cancel: () => void };

type Source = {
  readonly emitter: Emitter;
  readonly place: () => Vector;
  own: Graphic | undefined;
  heard: readonly Heard[];
};

const heardAt = (context: AudioContext): number => {
  const { contextTime = 0, performanceTime = 0 } = context.getOutputTimestamp?.() ?? {};
  if (performanceTime > 0) return contextTime + (performance.now() - performanceTime) / 1000;
  return context.currentTime - (context.outputLatency || context.baseLatency || 0);
};

export const createSounds = (
  context: AudioContext,
  synth: Synth,
  scene: Pick<ShownScene, "graphics">,
  game: Scene,
  moment: () => number,
): Sounds => {
  const sources = new Map<number, Source>();
  const [ahead, up] = [new Vector3(0, 0, 1), new Vector3(0, 1, 0)];
  let shift = Number.NaN;
  let looked = 0;

  const follow = (now: number) => {
    const wanted = heardAt(context) - now / 1000;
    const far = wanted - shift;
    shift = Math.abs(far) < SOUNDS.jump ? shift + far * SOUNDS.follows : wanted;
  };

  const secondsOf = (at: number): number => at / 1000 + shift;

  const placeOf = (id: number): (() => Vector) => {
    let last: Vector = [0, 0, 0];
    let node: TransformNode | null = null;
    return () => {
      if (!node || node.isDisposed()) node = game.getTransformNodeByName(`graphic-${id}`);
      if (node) last = [node.position.x, node.position.y, node.position.z];
      return last;
    };
  };

  const sourceOf = (id: number): Source => {
    const known = sources.get(id);
    if (known) return known;
    const place = placeOf(id);
    const made: Source = { emitter: synth.emit(), place, own: undefined, heard: [] };
    made.emitter.move(place());
    sources.set(id, made);
    return made;
  };

  const play = (source: Source, voices: readonly Voice[], now: number) => {
    const isAhead = ({ voice }: Heard) => voice.at > now + SOUNDS.settled;
    const isWanted = ({ voice }: Heard) => voices.some((own) => isSameVoice(own, voice));
    source.heard.filter((own) => isAhead(own) && !isWanted(own)).forEach(({ cancel }) => cancel());
    const kept = source.heard.filter(
      (own) => isWanted(own) || (!isAhead(own) && own.voice.at > now - SOUNDS.remembers),
    );
    const news = voices
      .filter((own) => own.at > now - SOUNDS.late && !kept.some(({ voice }) => isSameVoice(own, voice)))
      .map((voice) => ({ voice, cancel: source.emitter.strike(voice, secondsOf(voice.at)) }));
    source.heard = [...kept, ...news];
  };

  const listen = () => {
    const camera = game.activeCamera;
    if (!camera) return;
    const { x, y, z } = camera.globalPosition;
    const [front, top] = [camera.getDirection(ahead), camera.getDirection(up)];
    synth.listen([x, y, z], [front.x, front.y, front.z], [top.x, top.y, top.z]);
  };

  const tidy = (now: number) => {
    if (now < looked + SOUNDS.looks) return;
    looked = now;
    [...sources].forEach(([id, { own, emitter }]) => {
      const waits = own?.voices.some(({ at }) => at > now) || (own?.hum.at(-1)?.at ?? 0) > now;
      if (waits || !emitter.isQuiet()) return;
      emitter.end();
      sources.delete(id);
    });
  };

  return {
    update() {
      if (context.state !== "running") return;
      const now = moment();
      follow(now);
      listen();
      scene.graphics.forEach((own, id) => {
        const known = sources.get(id);
        if (known?.own === own || (!known && own.voices.length + own.hum.length === 0)) return;
        const isOld = !known && !own.voices.some(({ at }) => at > now) && (own.hum.at(-1)?.at ?? 0) < now;
        if (isOld) return;
        const source = sourceOf(id);
        const before = source.own;
        source.own = own;
        if (before?.voices !== own.voices) play(source, own.voices, now);
        if (before?.hum !== own.hum) source.emitter.hum(own.hum, secondsOf);
      });
      sources.forEach((source, id) => {
        if (source.own && !scene.graphics.has(id)) {
          source.own = undefined;
          play(source, [], now);
          source.emitter.hum([], secondsOf);
        }
        source.emitter.move(source.place());
      });
      tidy(now);
    },
    clear() {
      sources.forEach(({ emitter, heard }) => {
        heard.forEach(({ cancel }) => cancel());
        emitter.end();
      });
      sources.clear();
      synth.forget();
      shift = Number.NaN;
    },
    hear: synth.hear,
  };
};
