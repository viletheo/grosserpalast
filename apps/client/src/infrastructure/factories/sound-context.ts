const LATENCY = 0.06;

const GESTURES = ["pointerdown", "keydown", "touchend"] as const;

export const createSoundContext = (page: EventTarget): AudioContext => {
  const context = new AudioContext({ latencyHint: LATENCY });
  const wake = () => {
    context.resume().then(
      () => GESTURES.forEach((name) => page.removeEventListener(name, wake)),
      () => undefined,
    );
  };
  GESTURES.forEach((name) => page.addEventListener(name, wake, { passive: true }));
  return context;
};
