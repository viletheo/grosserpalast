export const GHOST = {
  radius: 0.25,
  height: 1.4,
  eyes: 1.25,
  alpha: 0.45,
  follow: 14,
  farthest: 6,
  nearest: 0.7,
} as const;

export const LABEL = {
  messages: 4,
  width: 1024,
  line: 64,
  scale: 1 / 320,
  above: 0.3,
  font: "300 34px ui-sans-serif, system-ui, sans-serif",
  idFont: "500 36px ui-monospace, monospace",
  ink: "#ececec",
  paper: "rgb(8 8 8 / 58%)",
} as const;
