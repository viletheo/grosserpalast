import type { Button } from "@rabbithxle/shared/remote/types/remote";
import type { SceneHost } from "../../domain/ports/scene-host.js";
import { placedBefore, shareOf } from "../../domain/rules/offer.js";
import type { Hand } from "../../domain/types/remote.js";
import type { View } from "../types/ghost.js";
import type { Buttons, Stage } from "../types/remote.js";

export const createButtons = (
  host: Pick<SceneHost, "press">,
  hand: Hand,
  stage: Pick<Stage, "moment" | "preview">,
  look: () => View | undefined,
  onError: (error: unknown) => void,
): Buttons => {
  const downs = new Map<Button, number>();
  let last = 0;

  const send = (button: Button, isUp: boolean) => {
    last += 1;
    const [id, at, eyes] = [last, stage.moment(), look()];
    const held = at - (downs.get(button) ?? at);
    const isTime = (hand.pushOf(button) !== undefined) === isUp;
    const offer = isTime ? hand.take(button) : undefined;
    if (offer) stage.preview(id, placedBefore(offer, eyes, held), at);
    host
      .press({
        id,
        button,
        at,
        ...(isUp && { isUp }),
        ...(offer && { offer: offer.id }),
        ...(eyes && { eyes }),
      })
      .catch(onError);
    return at;
  };

  return {
    down(button) {
      if (!downs.has(button)) downs.set(button, send(button, false));
    },
    up(button) {
      if (!downs.has(button)) return;
      if (hand.pushOf(button)) send(button, true);
      downs.delete(button);
    },
    cancel: () => downs.clear(),
    force() {
      const shares = [...downs].flatMap(([button, at]) => {
        const push = hand.pushOf(button);
        return push ? [shareOf(push, stage.moment() - at)] : [];
      });
      return shares.length > 0 ? Math.max(...shares) : undefined;
    },
  };
};
