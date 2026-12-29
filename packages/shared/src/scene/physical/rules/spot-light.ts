import type { Vector } from "../../space/types/vector.js";
import { SPOT } from "../constants/spot-light.js";
import type { Blinds } from "../types/air.js";
import type { SentPane } from "../types/block.js";
import type { LightSource, PaneTable, ShownLight, SpotLight } from "../types/spot-light.js";
import { AXES, gather, type Screen, type Sunlight, sunWayOf } from "./gather.js";

export const NO_PANES: PaneTable = { count: 0, at: [], side: [] };

export const paneTable = (panes: readonly SentPane[]): PaneTable => {
  const own = panes.slice(0, SPOT.panes);
  const padded = (values: readonly number[]) => [...values, ...new Array<number>(SPOT.panes * 4 - values.length).fill(0)];
  return own.length === 0
    ? NO_PANES
    : {
        count: own.length,
        at: padded(own.flatMap(([x, y, z, , , , , , reach]) => [x, y, z, reach])),
        side: padded(own.flatMap(([, , , side, ahead, tall, columns, rows]) => [side, ahead, tall, columns * 16 + rows])),
      };
};

export const spotLightAt = (
  point: Vector,
  { lamps, gathered, sun }: LightSource,
  screen: Screen,
  sunlight?: Sunlight,
): SpotLight => {
  const faces = AXES.map((axis) => gather(point, axis, lamps, gathered, screen));
  return {
    light: faces.flatMap(({ light }) => light),
    way: faces.flatMap(({ way }) => way),
    share: sun?.isOpen && sunlight ? sunlight(point, sunWayOf(sun)) : 0,
  };
};

export const awayFrom = ([x, y, z]: Vector, { low, high }: Pick<Blinds, "low" | "high">): number =>
  Math.hypot(
    Math.max(0, low[0] - x, x - high[0]),
    Math.max(0, low[1] - y, y - high[1]),
    Math.max(0, low[2] - z, z - high[2]),
  );

export const roomOf = ({ low, high }: Pick<Blinds, "low" | "high">): number =>
  (high[0] - low[0]) * (high[1] - low[1]) * (high[2] - low[2]);

export const cellOf = ([x, y, z]: Vector): string =>
  [x, y, z].map((own) => Math.floor(own / SPOT.cell)).join(",");

export const easeLight = (shown: ShownLight, { light, way, share }: SpotLight, part: number): void => {
  light.forEach((own, index) => {
    shown.light[index] = (shown.light[index] ?? own) + (own - (shown.light[index] ?? own)) * part;
  });
  way.forEach((own, index) => {
    shown.way[index] = (shown.way[index] ?? own) + (own - (shown.way[index] ?? own)) * part;
  });
  shown.share += (share - shown.share) * part;
};
