import type { SentPane } from "../types/block.js";

export const PANE_BAR = 0.05;

export const paneCorners = (
  panes: readonly SentPane[],
): { positions: number[]; indices: number[]; uvs: number[] } => {
  const [positions, indices, uvs]: [number[], number[], number[]] = [[], [], []];
  panes.forEach(([x, y, z, side, ahead, tall, columns, rows, reach]) => {
    const half = Math.hypot(side, ahead) || 1;
    const bar = PANE_BAR / 2 / half;
    const rail = PANE_BAR / 2 / tall;
    for (let column = 0; column < columns; column += 1) {
      for (let row = 0; row < rows; row += 1) {
        const [a, b] = [(column / columns) * 2 - 1 + bar, ((column + 1) / columns) * 2 - 1 - bar];
        const [low, high] = [row / rows + rail, (row + 1) / rows - rail];
        const first = positions.length / 3;
        for (const [across, up] of [
          [a, low],
          [b, low],
          [b, high],
          [a, high],
        ] as const) {
          positions.push(x + side * across, y + tall * up, z + ahead * across);
          uvs.push(reach, 0);
        }
        indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
      }
    }
  });
  return { positions, indices, uvs };
};
