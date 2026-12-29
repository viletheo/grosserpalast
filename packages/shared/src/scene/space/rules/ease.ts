export const easeInOut = (t: number): number => t * t * (3 - 2 * t);

export const easeInOutSpeed = (t: number): number => 6 * t * (1 - t);

const STOPS = [
  [0, 0],
  [0.08, -0.025],
  [0.16, 0],
  [0.62, 1.08],
  [0.84, 0.985],
  [1, 1],
] as const;

export const bounceInOut = (t: number): number => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const next = STOPS.findIndex(([at]) => at > t);
  const [from, to] = [STOPS[next - 1] ?? STOPS[0], STOPS[next] ?? STOPS[0]];
  return from[1] + (to[1] - from[1]) * easeInOut((t - from[0]) / (to[0] - from[0]));
};

export const pushOff = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t);

const IMPACT = { calm: 4.75, waves: 3 * Math.PI, most: 0.5119 } as const;

export const IMPACT_PACE = IMPACT.waves / IMPACT.most;

export const impact = (t: number): number =>
  t <= 0 || t >= 1 ? 0 : (Math.exp(-IMPACT.calm * t) * Math.sin(IMPACT.waves * t)) / IMPACT.most;

const PEAK = 0.12;
const SWINGS = 1.75;

export const bounceThereAndBack = (t: number): number => {
  if (t <= 0 || t >= 1) return 0;
  if (t < PEAK) return easeInOut(t / PEAK);
  const rest = (t - PEAK) / (1 - PEAK);
  const calm = Math.exp((-7 * rest * rest) / (rest + 0.12)) * (1 - rest * rest);
  return Math.cos(2 * Math.PI * SWINGS * rest) * calm;
};
