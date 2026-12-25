export type Point = readonly [x: number, y: number];

export type Stroke = {
  readonly points: readonly Point[];
  readonly round?: boolean;
};
