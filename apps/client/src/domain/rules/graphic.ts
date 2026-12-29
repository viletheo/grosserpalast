import type { Graphic, SentGraphic } from "@rabbithxle/shared/scene/physical/types/graphic";
import { isOver } from "@rabbithxle/shared/scene/space/rules/bend";
import type { Bend } from "@rabbithxle/shared/scene/space/types/bend";

type Moment = { readonly at: number };

const INSTANT = 1;

const stillUntil = <Key extends Moment>(last: Key | undefined, from: number): readonly Key[] =>
  last && last.at < from - INSTANT && from < Infinity ? [{ ...last, at: from - INSTANT }] : [];

const joined = <Key extends Moment>(
  before: readonly Key[],
  sent: readonly Key[],
  moment: number,
): Key[] => {
  const from = sent[0]?.at ?? Infinity;
  const kept = before.filter(({ at }, index) => {
    const next = before[index + 1];
    return at < from && (!next || next.at > moment);
  });
  const last = before.at(-1);
  return [...kept, ...stillUntil(kept.at(-1) === last ? last : undefined, from), ...sent];
};

const bendsOf = (
  before: readonly Bend[],
  sent: readonly Bend[],
  moment: number,
): readonly Bend[] => [
  ...before.filter(
    (own) =>
      (own.way === "there" || own.way === "impact") &&
      own.at <= moment &&
      !isOver(own, moment) &&
      !sent.some(({ at, way }) => at === own.at && way === own.way),
  ),
  ...sent.filter((own) => !isOver(own, moment)),
];

const turningOf = (
  before: Graphic["turning"],
  sent: Graphic["turning"] | undefined,
  moment: number,
): Graphic["turning"] => {
  if (!sent) return sent === null ? null : before;
  return { axis: sent.axis, keys: joined(before?.keys ?? [], sent.keys, moment) };
};

export const afterNews = (
  before: Graphic,
  { id: _id, motion, bends, turning, hum, ...own }: SentGraphic,
  moment: number,
): Graphic => ({
  ...before,
  ...own,
  motion: motion ? (motion.length > 0 ? joined(before.motion, motion, moment) : []) : before.motion,
  bends: bends ? bendsOf(before.bends, bends, moment) : before.bends,
  turning: turningOf(before.turning, turning, moment),
  hum: hum ? (hum.length > 0 ? joined(before.hum, hum, moment) : []) : before.hum,
});

export const contradicts = (news: SentGraphic, shown: SentGraphic | undefined): boolean => {
  const [begins, ends] = [news.motion?.[0]?.at ?? Infinity, shown?.motion?.at(-1)?.at ?? -Infinity];
  return begins < ends;
};

const later = <Own extends Moment>(keys: readonly Own[], by: number): readonly Own[] =>
  keys.map((own) => ({ ...own, at: own.at + by }));

export const delayed = (sent: SentGraphic, by: number): SentGraphic => {
  const { motion, bends, voices, hum, turning } = sent;
  return {
    ...sent,
    ...(motion && { motion: later(motion, by) }),
    ...(bends && { bends: later(bends, by) }),
    ...(voices && { voices: later(voices, by) }),
    ...(hum && { hum: later(hum, by) }),
    ...(turning && { turning: { ...turning, keys: later(turning.keys, by) } }),
  };
};
