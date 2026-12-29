export const SYNTH = {
  volume: 1.1,
  near: 2.4,
  fades: 1.1,
  air: 14,
  clearest: 18_000,
  sharpness: 0.6,
  soon: 0.012,
  release: 0.03,
  tail: 0.25,
  attack: 0.008,
  rings: 0.075,
  faint: 0.05,
  narrow: 1.6,
  unheard: 0.0015,
  crowd: 4,
  moves: 0.02,
  opens: 0.04,
  between: 40,
  sound: 343,
  glides: 0.09,
  fallen: 7,
  detail: 8,
} as const;

export const ECHO = {
  split: 900,
  spread: 1 / 3,
  longest: 3.5,
  opens: 0.018,
  smear: 0.0016,
  changes: 0.7,
  thins: 18,
} as const;

export const TEXTURES = {
  roll: { rate: 8000, long: 3.393, grains: 900, uneven: 0.7, grain: 0.06, low: 40, high: 420, other: 0.3, laps: 3, seams: 9, seam: 1.1 },
  rub: { rate: 16_000, long: 1.7, grains: 5200, uneven: 0.6, grain: 0.012, low: 220, high: 3200, other: 0.35, laps: 0, seams: 0, seam: 0 },
  air: { rate: 16_000, long: 2.3, grains: 24, uneven: 0.3, grain: 0.2, low: 60, high: 2400, other: 0, laps: 0, seams: 0, seam: 0 },
} as const;

export const LEVEL = 0.16;
