export const GEOMETRY = {
  thickness: 0.4,
  wall: 0.3,
  segments: 16,
  cell: 0.75,
  patch: 4,
  strip: 4,
  chunk: 32,
  baseboard: 0.17,
  doorWidth: 2,
  doorSides: 1.4,
  doorHeight: 2.35,
  variants: 2,
  spacing: 4,
  fixture: 0.92,
  solid: 0.5,
  stride: 0.55,
  eaves: 3.3,
} as const;

export const WALL_LEVELS = [0, 0.067, 0.183, 0.367, 0.567, 0.75, 0.883, 0.96, 1] as const;

export const HEDGE_LEVELS = [0, 0.35, 0.7, 1] as const;

export const FLOOR_LANES = [-1, -0.875, -0.65, -0.35, 0, 0.35, 0.65, 0.875, 1] as const;

export const CABINET = { width: 0.5, height: 1.32, depth: 0.62, drawers: 4 } as const;
