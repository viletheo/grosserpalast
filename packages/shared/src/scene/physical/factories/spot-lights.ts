import type { Vector } from "../../space/types/vector.js";
import { SPOT } from "../constants/spot-light.js";
import { createScreen, createSunlight, type Screen, type Sunlight } from "../rules/gather.js";
import { awayFrom, cellOf, paneTable, roomOf, spotLightAt } from "../rules/spot-light.js";
import type { FoundLight, LightSource, PaneTable, SpotLight } from "../types/spot-light.js";

type Lit = {
  readonly source: LightSource;
  readonly screen: Screen;
  readonly sunlight: Sunlight | undefined;
  readonly panes: PaneTable;
  readonly spots: Map<string, SpotLight>;
};

export type SpotLights = {
  readonly add: (key: string, source: LightSource) => void;
  readonly remove: (key: string) => void;
  readonly show: (keys: ReadonlySet<string>) => void;
  readonly renew: () => void;
  readonly at: (point: Vector, isFirst: boolean) => FoundLight | undefined;
};

export const createSpotLights = (): SpotLights => {
  const known = new Map<string, Lit>();
  let shown: readonly Lit[] = [];
  let left: number = SPOT.each;

  const around = (point: Vector): Lit | undefined => {
    let [best, least, room]: [Lit | undefined, number, number] = [undefined, Infinity, Infinity];
    shown.forEach((own) =>
      own.source.blinds.forEach((blinds) => {
        const [away, size] = [awayFrom(point, blinds), roomOf(blinds)];
        if (away > least || (away === least && size >= room)) return;
        [best, least, room] = [own, away, size];
      }),
    );
    return best;
  };

  return {
    add(key, source) {
      const screen = createScreen(source.blinds);
      const { sun, panes } = source;
      const sunlight = sun && createSunlight(sun, panes, screen, sun.crowns);
      known.set(key, { source, screen, sunlight, panes: paneTable(panes), spots: new Map() });
    },
    remove: (key) => void known.delete(key),
    show(keys) {
      shown = [...known].flatMap(([key, own]) => (keys.has(key) ? [own] : []));
    },
    renew() {
      left = SPOT.each;
    },
    at(point, isFirst) {
      const own = around(point);
      if (!own) return undefined;
      const cell = cellOf(point);
      const found = own.spots.get(cell);
      if (found || (left <= 0 && !isFirst)) return { panes: own.panes, spot: found };
      left -= 1;
      const spot = spotLightAt(point, own.source, own.screen, own.sunlight);
      own.spots.set(cell, spot);
      return { panes: own.panes, spot };
    },
  };
};
