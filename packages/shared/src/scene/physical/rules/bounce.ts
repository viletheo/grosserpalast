import type { Vector } from "../../space/types/vector.js";
import { BOUNCE } from "../constants/bounce.js";
import type { Gathered } from "../types/air.js";
import type { BakedSun, SentPane, SentSkin } from "../types/block.js";
import type { Lamp, Rgb } from "../types/surface.js";
import { type Screen, sunWayOf } from "./gather.js";

export type Bounced = {
  readonly lamps: readonly Lamp[];
  readonly gathered: Gathered;
};

export const enteringBy = ([, , , side, ahead, tall]: SentPane, way: Vector): number =>
  2 * tall * Math.abs(way[0] * ahead - way[2] * side);

export const paleOf = (tint: Rgb): Rgb => {
  const mean = (tint[0] + tint[1] + tint[2]) / 3;
  const own = (value: number) => value + (mean - value) * BOUNCE.pale;
  return [own(tint[0]), own(tint[1]), own(tint[2])];
};

export const bouncedLamp = (pane: SentPane, { toward, tint }: BakedSun, screen: Screen): Lamp | undefined => {
  const [x, y, z, , , tall] = pane;
  const way = sunWayOf({ toward });
  const { back, far, returns, up } = BOUNCE;
  const from: Vector = [x - way[0] * 0.3, y + tall / 2 - way[1] * 0.3, z - way[2] * 0.3];
  const share = screen.blocks(...from, from[0] - way[0] * far, from[1] - way[1] * far, from[2] - way[2] * far);
  if (share >= 1) return undefined;
  const long = Math.max(0.4, share * far - back);
  const own = paleOf(tint);
  const most = Math.max(...own);
  return {
    position: [from[0] - way[0] * long, from[1] - way[1] * long + up, from[2] - way[2] * long],
    tint: [own[0] / most, own[1] / most, own[2] / most],
    power: (enteringBy(pane, way) * returns * most) / (2 * Math.PI),
  };
};

export const facesOf = (blinds: SentSkin["blinds"]): number =>
  blinds.reduce((sum, { low, high }) => {
    const [wide, tall, deep] = [high[0] - low[0], high[1] - low[1], high[2] - low[2]];
    return sum + 2 * (wide * deep + wide * tall + deep * tall);
  }, 0);

export const bouncedIn = (
  { gathered, blinds, panes, sun }: Pick<SentSkin, "gathered" | "blinds" | "panes" | "sun">,
  screen: Screen,
): Bounced => {
  if (!sun || sun.isOpen || panes.length === 0) return { lamps: [], gathered };
  const way = sunWayOf(sun);
  const entering = panes.reduce((sum, pane) => sum + enteringBy(pane, way), 0);
  const { inner, most, returns } = BOUNCE;
  const share = Math.min(most * Math.abs(way[1]), (entering * returns) / (facesOf(blinds) * (1 - inner)));
  const pale = paleOf(sun.tint);
  const over = (own: Rgb): Rgb => [own[0] + pale[0] * share, own[1] + pale[1] * share, own[2] + pale[2] * share];
  return {
    lamps: panes.flatMap((pane) => bouncedLamp(pane, sun, screen) ?? []),
    gathered: { ...gathered, ambient: over(gathered.ambient), sky: over(gathered.sky), rim: over(gathered.rim) },
  };
};
