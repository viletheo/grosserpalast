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
  font: "34px system-ui, sans-serif",
  idFont: "bold 44px monospace",
  ink: "#ffffff",
  paper: "rgb(16 24 32 / 75%)",
} as const;
