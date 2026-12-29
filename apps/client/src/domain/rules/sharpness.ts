export type Trial = { readonly from: number; readonly mean: number };

export type Sharpness = {
  readonly softness: number;
  readonly spent: number;
  readonly frames: number;
  readonly busy: number;
  readonly best: number;
  readonly rest: number;
  readonly trial: Trial | undefined;
};

export const SHARPNESS = {
  slowest: 1000 / 55,
  fastest: 1000 / 75,
  step: 0.15,
  softest: 1.4,
  finest: 2,
  wait: 1200,
  worth: 0.1,
  worse: 0.12,
  rest: 20000,
  busy: 0.75,
} as const;

export const SHARP: Sharpness = {
  softness: 1,
  spent: 0,
  frames: 0,
  busy: 0,
  best: Infinity,
  rest: 0,
  trial: undefined,
};

const judged = ({ softness }: Sharpness, { from, mean: before }: Trial, mean: number): boolean =>
  softness > from ? mean < before * (1 - SHARPNESS.worth) : mean < before * (1 + SHARPNESS.worse);

export const scaleOf = ({ softness }: Sharpness, ratio: number): number => softness / ratio;

export const ratioOf = (screen: number): number => Math.min(SHARPNESS.finest, Math.max(1, screen));

export const sharpnessAfter = (
  own: Sharpness,
  elapsed: number,
  busy: number,
  ratio = 1,
): Sharpness => {
  const { slowest, fastest, wait, rest } = SHARPNESS;
  const [step, softest] = [SHARPNESS.step * ratio, SHARPNESS.softest * ratio];
  const next = { ...own, spent: own.spent + elapsed, frames: own.frames + 1, busy: own.busy + busy };
  if (next.spent < wait) return next;
  const mean = next.spent / next.frames;
  const isBusy = next.busy / next.spent > SHARPNESS.busy;
  const fresh: Sharpness = {
    ...own,
    spent: 0,
    frames: 0,
    busy: 0,
    best: Math.min(own.best, mean),
    rest: Math.max(0, own.rest - next.spent),
    trial: undefined,
  };
  if (own.trial && !judged(own, own.trial, mean)) return { ...fresh, softness: own.trial.from, rest };
  if (fresh.rest > 0) return fresh;
  const trial = { from: own.softness, mean };
  if (mean > slowest && !isBusy && own.softness < softest)
    return { ...fresh, softness: Math.min(softest, own.softness + step), trial };
  if (mean < Math.max(fastest, fresh.best * 1.04) && own.softness > 1)
    return { ...fresh, softness: Math.max(1, own.softness - step), trial };
  return fresh;
};
