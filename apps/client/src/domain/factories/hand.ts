import type { Button, SentOffer, SentPush } from "@rabbithxle/shared/remote/types/remote";
import type { Hand } from "../types/remote.js";

export const createHand = (): Hand => {
  const offers = new Map<number, SentOffer>();
  const taken = new Set<number>();
  const pushes = new Map<Button, SentPush>();
  return {
    deal({ offers: fresh, gone, rooms = [] }) {
      gone.forEach((id) => offers.delete(id));
      fresh.forEach((own) => {
        offers.set(own.id, own);
        if (own.push) pushes.set(own.button, own.push);
      });
      rooms.forEach(({ id, ...room }) => {
        const own = offers.get(id);
        if (own) offers.set(id, { ...own, room });
      });
      taken.forEach((id) => offers.delete(id));
    },
    take(button) {
      const own = [...offers.values()].find((one) => one.button === button);
      if (!own) return undefined;
      offers.delete(own.id);
      taken.add(own.id);
      return own;
    },
    pushOf: (button) => pushes.get(button),
    clear() {
      [offers, taken, pushes].forEach((own) => own.clear());
    },
  };
};
