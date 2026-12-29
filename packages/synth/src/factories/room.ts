import type { Echo } from "@rabbithxle/shared/scene/sound/types/hearing";
import { ECHO } from "../constants/synth.js";
import { impulseOf, nameOfEcho } from "../rules/echo.js";
import type { Room } from "../types/hearing.js";

type Slot = {
  readonly name: string;
  readonly echo: ConvolverNode;
  readonly level: GainNode;
};

export const createRoom = (
  context: BaseAudioContext,
  exit: AudioNode,
  later: (run: () => void, seconds: number) => void = (run, seconds) =>
    void setTimeout(run, seconds * 1000),
): Room => {
  const entry = new GainNode(context, { gain: 1 });
  let slot: Slot | undefined;
  let wanted: Echo | undefined;
  let isChanging = false;

  const slotOf = (own: Echo): Slot => {
    const sides = impulseOf(own, context.sampleRate);
    const buffer = context.createBuffer(2, sides[0].length, context.sampleRate);
    sides.forEach((samples, side) => buffer.getChannelData(side).set(samples));
    const echo = new ConvolverNode(context, { buffer, disableNormalization: true });
    const level = new GainNode(context, { gain: 0 });
    entry.connect(echo).connect(level).connect(exit);
    return { name: nameOfEcho(own), echo, level };
  };

  const change = () => {
    if (isChanging || (wanted && nameOfEcho(wanted)) === slot?.name) return;
    isChanging = true;
    const before = slot;
    const now = context.currentTime;
    slot = wanted && slotOf(wanted);
    slot?.level.gain.setTargetAtTime(1, now, ECHO.changes / 4);
    before?.level.gain.setTargetAtTime(0, now, ECHO.changes / 4);
    later(() => {
      if (before) entry.disconnect(before.echo);
      before?.level.disconnect();
      isChanging = false;
      change();
    }, ECHO.changes);
  };

  return {
    entry,
    hear(echo) {
      wanted = echo;
      change();
    },
  };
};
