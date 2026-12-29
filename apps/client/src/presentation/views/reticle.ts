import { bounceInOut } from "@rabbithxle/shared/scene/space/rules/ease";
import { RETICLE } from "../constants/reticle.js";

const LEAST = 0.01;

export const createReticle = (
  circle: SVGCircleElement,
  force: () => number | undefined,
  now: () => number,
): (() => void) => {
  let [shown, left, since] = [0, 0, -Infinity];
  circle.setAttribute("stroke-width", String(RETICLE.dot));

  const closing = (): number => {
    const share = (now() - since) / RETICLE.closes;
    return Math.max(0, left * (1 - bounceInOut(share)));
  };

  return () => {
    const own = force();
    if (own === undefined) {
      if (since === -Infinity) [left, since] = [shown, now()];
      shown = closing();
    } else {
      [shown, since] = [own, -Infinity];
    }
    circle.setAttribute("r", String(Math.max(LEAST, shown * RETICLE.opens)));
  };
};
