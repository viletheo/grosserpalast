export type SkinLook = {
  readonly pixels: number;
  readonly metres: readonly [u: number, v: number];
  readonly relief: number;
  readonly metallic: number;
  readonly mode: "solid" | "cut" | "veil" | "leaf" | "water" | "glass" | "glow" | "gloom" | "beam" | "glare" | "stamp";
  readonly pattern: string;
};
