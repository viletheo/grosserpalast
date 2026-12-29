import { GRAPHIC } from "@rabbithxle/shared/scene/physical/constants/graphic";
import type { Graphic, SentGraphic } from "@rabbithxle/shared/scene/physical/types/graphic";
import { LAYER } from "../constants/remote.js";
import { afterNews, contradicts, delayed } from "../rules/graphic.js";
import type { Layer, ShownScene, Touched } from "../types/shown-scene.js";

type Table = ReadonlyMap<number, Graphic>;

const topIn = (table: Table, id: number): number => {
  const parent = table.get(id)?.parent ?? null;
  return parent === null ? id : topIn(table, parent);
};

const familyIn = (table: Table, top: number): readonly number[] =>
  [...table.keys()].filter((id) => topIn(table, id) === top);

export const createShownScene = (): ShownScene => {
  const known = new Map<number, Graphic>();
  const seen = new Map<number, Graphic>();
  const layers = new Map<number, Layer>();

  const look = (id: number, moment: number) => {
    const all = [...layers.values()];
    const own = all.reduce<Graphic | undefined>((before, { patches }) => {
      const patch = patches.get(id);
      return patch ? afterNews(before ?? GRAPHIC, patch, moment) : before;
    }, known.get(id));
    const isGone = all.some(({ gone }) => gone.includes(topIn(known, id)));
    if (own && !isGone) seen.set(id, own);
    else seen.delete(id);
  };

  const idsOf = ({ patches, gone }: Layer): readonly number[] => [
    ...patches.keys(),
    ...gone.flatMap((top) => familyIn(known, top)),
  ];

  const letGo = (news: readonly SentGraphic[]) =>
    layers.forEach((layer, id) => {
      const wrong = news.filter((own) => contradicts(own, layer.patches.get(own.id)));
      if (wrong.length === 0) return;
      const lost = new Set(wrong.map((own) => own.id));
      const patches = new Map([...layer.patches].filter(([own]) => !lost.has(own)));
      layers.set(id, { ...layer, patches });
    });

  const touching = (ids: readonly number[], moment: number, run: () => void): Touched => {
    const all = [...new Set(ids)];
    const topsNow = () => new Set(all.filter((id) => seen.has(id)).map((id) => topIn(seen, id)));
    const before = topsNow();
    run();
    all.forEach((id) => look(id, moment));
    return { tops: [...topsNow()], gone: [...before].filter((top) => !seen.has(top)) };
  };

  const drop = (ids: readonly number[], moment: number, also: readonly number[], run: () => void) =>
    touching(
      [...ids.flatMap((id) => layers.get(id) ?? []).flatMap(idsOf), ...also],
      moment,
      () => {
        ids.forEach((id) => layers.delete(id));
        run();
      },
    );

  return {
    graphics: seen,
    topOf: (id) => topIn(seen, id),
    familyOf: (top) => familyIn(seen, top),
    change({ changed: { graphic = [] }, gone, settles = [] }, moment) {
      const lost = gone.flatMap((id) => familyIn(known, id));
      return drop(settles, moment, [...lost, ...graphic.map(({ id }) => id)], () => {
        letGo(graphic);
        lost.forEach((id) => known.delete(id));
        graphic.forEach((own) =>
          known.set(own.id, afterNews(known.get(own.id) ?? GRAPHIC, own, moment)),
        );
      });
    },
    preview(id, { graphic, gone }, at, moment) {
      const patches = new Map(graphic.map((own) => [own.id, delayed(own, at)]));
      const layer = { since: at, patches, gone };
      return touching(idsOf(layer), moment, () => layers.set(id, layer));
    },
    expire(moment) {
      const old = [...layers].filter(([, { since }]) => moment > since + LAYER.patience);
      return old.length > 0 ? drop(old.map(([id]) => id), moment, [], () => undefined) : undefined;
    },
    clear() {
      [known, seen, layers].forEach((own) => own.clear());
    },
  };
};
