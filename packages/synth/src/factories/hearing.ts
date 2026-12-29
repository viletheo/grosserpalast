import { areasIn, cellAt } from "@rabbithxle/shared/scene/sound/rules/spread";
import type { Heard, Spread, Way } from "@rabbithxle/shared/scene/sound/types/hearing";
import type { Hearing, Passage } from "../types/hearing.js";

type Known = {
  readonly spread: Spread;
  readonly areas: Int16Array;
  readonly heard: Map<number, Listened>;
};

type Listened = {
  readonly heard: Heard;
  readonly passages: readonly Passage[];
};

const passageOf = (
  { corners }: Heard,
  [gain, echoes, tone, corner, beyond]: Way,
): Passage => ({ gain, echoes, tone, by: corners[corner], beyond });

export const createHearing = (): Hearing => {
  const places = new Map<string, Known>();
  let place: Known | undefined;
  let own: Listened | undefined;

  return {
    hear({ place: name, from, spread, heard }) {
      if (spread) places.set(name, { spread, areas: areasIn(spread), heard: new Map() });
      place = places.get(name);
      if (heard) {
        const passages = heard.ways.map((way) => passageOf(heard, way));
        place?.heard.set(from, { heard, passages });
      }
      own = place?.heard.get(from);
    },
    echo: () => own?.heard.echo,
    passageTo(at) {
      if (!place || !own) return undefined;
      const area = place.areas[cellAt(place.spread, at)] ?? -1;
      return own.passages[own.heard.to[area] ?? -1];
    },
    clear() {
      places.clear();
      [place, own] = [undefined, undefined];
    },
  };
};
