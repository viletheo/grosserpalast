import { opposite } from "../../space/rules/vector.js";
import type { Joint } from "../types/fitting.js";
import { UP } from "../constants/directions.js";
import { CABINET, GEOMETRY } from "../constants/geometry.js";
import { PAINT } from "../constants/paint.js";
import type { Frame, Paint, Rgb, Surface } from "../types/surface.js";
import { lettering, textWidth } from "./lettering.js";
import { randomAt } from "./random.js";
import { box, frameFacing, moveFrame, panel, pointIn, shadow, sheet, turnFrame } from "./solids.js";
import { block } from "./hulls.js";

export const cabinet = (frame: Frame, variant: number): Surface[] => {
  const { width, height, depth, drawers } = CABINET;
  const tall = (height - 0.06) / drawers;
  const opened = randomAt(variant, 0) < 0.35 ? Math.floor(randomAt(variant, 1) * drawers) : -1;
  return [
    ...box(frame, [0, height / 2, depth / 2 + 0.02], [width, height, depth], PAINT.steel, ["bottom", "top"]),
    ...box(frame, [0, height + 0.012, depth / 2 + 0.03], [width + 0.02, 0.03, depth + 0.03], PAINT.black, ["bottom"]),
    ...Array.from({ length: drawers }, (_, index) => {
      const level = 0.04 + tall * (index + 0.5);
      const slid = index === opened ? 0.24 : 0;
      const face = depth + 0.035 + slid;
      return [
        ...(slid > 0
          ? [
              ...box(frame, [0, level - 0.03, depth + slid / 2], [width - 0.08, tall - 0.12, slid], PAINT.black, ["back"]),
              ...[0, 1, 2, 3].map((file) =>
                panel(
                  frame,
                  [0, level + 0.06, depth + 0.05 + file * 0.05],
                  [width - 0.14, 0.1],
                  PAINT.paper,
                ),
              ),
            ]
          : []),
        panel(frame, [0, level, face], [width - 0.04, tall - 0.03], PAINT.drawer),
        ...box(frame, [0, level + tall * 0.24, face + 0.015], [0.16, 0.02, 0.03], PAINT.black, ["back"]),
        panel(frame, [0, level - 0.01, face + 0.004], [0.12, 0.06], PAINT.label),
        panel(frame, [0, level - 0.01, face + 0.006], [0.08, 0.008], PAINT.ink),
      ];
    }).flat(),
  ];
};

export const cabinetRow = (frame: Frame, count: number, variant: number): Surface[] => {
  const { width, depth } = CABINET;
  return [
    ...Array.from({ length: count }, (_, index) => {
      const side = (index - (count - 1) / 2) * (width + 0.015);
      return cabinet(moveFrame(frame, [side, 0, 0]), variant + index * 31);
    }).flat(),
    ...shadow(frame, [0, 0, depth / 2], [count * width, depth], 0.65),
    ...block(
      frame,
      [0, CABINET.height / 2, depth / 2],
      [count * (width + 0.015), CABINET.height, depth],
    ),
  ];
};

export const paper = (frame: Frame, height: number): Surface[] => [
  sheet(frame, [0, height, 0], [0.21, 0.3], PAINT.paper),
  ...[-0.07, -0.02, 0.03, 0.08].map((line) =>
    sheet(frame, [line === 0.08 ? -0.03 : 0, height + 0.003, line], [line === 0.08 ? 0.09 : 0.15, 0.012], PAINT.ink),
  ),
];

export const scatteredPapers = (
  frame: Frame,
  count: number,
  spread: number,
  variant: number,
): Surface[] =>
  Array.from({ length: count }, (_, index) => {
    const at = (part: number) => (randomAt(variant, index * 3 + part) - 0.5) * 2;
    const place = moveFrame(frame, [at(0) * spread, 0, at(1) * spread * 0.6]);
    return paper(turnFrame(place, at(2) * Math.PI), 0.012 + index * 0.004);
  }).flat();

export const clock = (frame: Frame, height: number, variant: number): Surface[] => {
  const disc = (radius: number, depth: number, color: Rgb): Surface => ({
    points: Array.from({ length: 20 }, (_, index) => {
      const angle = (index / 20) * Math.PI * 2;
      return pointIn(frame, [Math.cos(angle) * radius, height + Math.sin(angle) * radius, depth]);
    }),
    facing: frame.out,
    part: "plain",
    color,
  });
  const hand = (length: number, angle: number): Surface => {
    const [x, y] = [Math.sin(angle), Math.cos(angle)];
    const at = (along: number, across: number) =>
      pointIn(frame, [x * along + y * across, height + y * along - x * across, 0.05]);
    return {
      points: [at(-0.02, -0.008), at(-0.02, 0.008), at(length, 0.008), at(length, -0.008)],
      facing: frame.out,
      part: "plain",
      color: PAINT.black,
    };
  };
  return [
    disc(0.17, 0.03, PAINT.black),
    disc(0.145, 0.04, PAINT.label),
    hand(0.075, randomAt(variant, 0) * Math.PI * 2),
    hand(0.115, randomAt(variant, 1) * Math.PI * 2),
  ];
};

export const pilaster = (frame: Frame, wall: Paint, height: number): Surface[] => {
  return [
    ...box(frame, [0, height / 2, 0.11], [0.5, height, 0.22], wall, ["back", "top", "bottom"]),
    ...block(frame, [0, height / 2, 0.11], [0.5, height, 0.22]),
    ...box(frame, [0, GEOMETRY.baseboard / 2, 0.12], [0.56, GEOMETRY.baseboard, 0.26], PAINT.black, ["back", "bottom"]),
  ];
};

export const column = (frame: Frame, wall: Paint, height: number): Surface[] => {
  return [
    ...box(frame, [0, height / 2, 0], [0.8, height, 0.8], wall, ["top", "bottom"]),
    ...block(frame, [0, height / 2, 0], [0.8, height, 0.8]),
    ...box(frame, [0, GEOMETRY.baseboard / 2, 0], [0.88, GEOMETRY.baseboard, 0.88], PAINT.black, ["bottom"]),
    ...shadow(frame, [0, 0, 0], [0.8, 0.8], 0.5),
  ];
};

export const desk = (frame: Frame, width: number, variant: number): Surface[] => [
  ...box(frame, [0, 0.74, 0], [width, 0.05, 0.8], PAINT.wood),
  ...[-1, 1].flatMap((side) =>
    box(frame, [side * (width / 2 - 0.24), 0.36, 0], [0.42, 0.72, 0.7], PAINT.steel),
  ),
  ...box(frame, [0, 0.45, 0.32], [width - 0.8, 0.5, 0.03], PAINT.steel),
  ...box(frame, [-0.15, 1.02, 0.12], [0.56, 0.36, 0.04], PAINT.black),
  panel(frame, [-0.15, 1.02, 0.145], [0.5, 0.3], PAINT.screen),
  ...box(frame, [-0.15, 0.81, 0.12], [0.08, 0.1, 0.05], PAINT.black),
  ...box(frame, [-0.15, 0.78, -0.18], [0.44, 0.025, 0.15], PAINT.black),
  ...[0, 1, 2].flatMap((index) =>
    paper(
      turnFrame(
        moveFrame(frame, [width / 2 - 0.35 + index * 0.05, 0, index * 0.04 - 0.05]),
        (randomAt(variant, index) - 0.5) * 0.8,
      ),
      0.772 + index * 0.004,
    ),
  ),
  ...box(frame, [0, 0.46, -0.85], [0.46, 0.07, 0.46], PAINT.ink),
  ...box(frame, [0, 0.82, -1.07], [0.44, 0.6, 0.06], PAINT.ink),
  ...box(frame, [0, 0.22, -0.85], [0.06, 0.42, 0.06], PAINT.black),
  ...box(frame, [0, 0.03, -0.85], [0.5, 0.04, 0.08], PAINT.black),
  ...box(frame, [0, 0.03, -0.85], [0.08, 0.04, 0.5], PAINT.black),
  ...shadow(frame, [0, 0, 0], [width, 0.8], 0.6),
  ...block(frame, [0, 0.38, 0], [width, 0.76, 0.8]),
  ...shadow(frame, [0, 0, -0.85], [0.3, 0.3], 0.45),
];

export const slogan = (
  frame: Frame,
  [title, subtitle]: readonly [string, string],
  size: number,
): Surface[] => {
  const width = (textWidth(title) * size) / 6;
  return [
    ...lettering(frame, title, [0, 1.95, 0.006], size, PAINT.ink),
    panel(frame, [0, 1.95 - size * 0.85, 0.006], [width, 0.018], PAINT.ink),
    ...lettering(frame, subtitle, [0, 1.95 - size * 1.3, 0.006], size * 0.36, PAINT.ink),
  ];
};

export const doorway = (
  frame: Frame,
  { width, height }: Joint,
  wall: Paint,
  outside: Paint,
  sign: string,
): Surface[] => {
  const behind: Frame = {
    ...frame,
    right: [-frame.right[0], 0, -frame.right[2]],
    out: [-frame.out[0], 0, -frame.out[2]],
  };
  const { wall: thick } = GEOMETRY;
  const { doorHeight } = GEOMETRY;
  const doorWidth = Math.max(GEOMETRY.doorWidth, width - GEOMETRY.doorSides);
  const side = (width - doorWidth) / 2;
  const lintel = height - doorHeight;
  const [middle, trim] = [-thick / 2, 0.11];
  return [
    ...[-1, 1].flatMap((hand) => [
      ...box(frame, [hand * (doorWidth + side) * 0.5, height / 2, middle], [side, height, thick], wall),
      ...box(
        frame,
        [hand * (doorWidth + side) * 0.5, GEOMETRY.baseboard / 2, middle],
        [side, GEOMETRY.baseboard, thick + 0.05],
        PAINT.black,
      ),
      ...box(
        frame,
        [hand * (doorWidth / 2 - trim / 2 + 0.03), doorHeight / 2, middle],
        [trim, doorHeight, thick + 0.1],
        PAINT.frame,
      ),
    ]),
    ...box(frame, [0, doorHeight + lintel / 2, middle], [doorWidth, lintel, thick], wall),
    ...box(frame, [0, doorHeight - trim / 2 + 0.03, middle], [doorWidth, trim, thick + 0.1], PAINT.frame),
    sheet(frame, [0, 0.01, middle], [doorWidth, thick + 0.1], PAINT.frame, UP),
    ...lettering(frame, sign, [0, doorHeight + lintel / 2 + 0.02, 0.006], 0.17, PAINT.ink),
    ...[-1, 1].map((hand) =>
      panel(
        behind,
        [hand * (doorWidth + side) * 0.5, (height + GEOMETRY.baseboard) / 2, thick + 0.003],
        [side, height - GEOMETRY.baseboard],
        outside,
      ),
    ),
    panel(behind, [0, doorHeight + lintel / 2, thick + 0.003], [doorWidth, lintel], outside),
    ...lettering(
      behind,
      sign,
      [0, doorHeight + lintel / 2 + 0.02, thick + 0.006],
      0.17,
      PAINT.ink,
    ),
  ];
};

export const lintel = (
  frame: Frame,
  width: number,
  low: number,
  tall: number,
  wall: Paint,
): Surface[] => {
  const behind = frameFacing(frame.origin, opposite(frame.out));
  return [
    panel(frame, [0, low + tall / 2, 0], [width, tall], wall),
    panel(behind, [0, low + tall / 2, 0.02], [width, tall], wall),
  ];
};
