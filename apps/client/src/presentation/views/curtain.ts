import { AWAITED, isLate, isOver, waitedOn } from "../../domain/rules/curtain.js";
import { statusView } from "./status.js";

export const createCurtain = (
  page: HTMLElement,
  curtain: HTMLElement,
  isReady: () => boolean,
): ((seconds: number, isConnected: boolean) => void) => {
  const note = curtain.querySelector<HTMLElement>(".curtain-note");
  let waiting = AWAITED;
  let isOpen = false;
  curtain.addEventListener("transitionend", ({ target }) => {
    if (isOpen && target === curtain) curtain.remove();
  });
  return (seconds, isConnected) => {
    if (isOpen) return;
    waiting = waitedOn(waiting, seconds, { isConnected, isReady: isConnected && isReady() });
    if (note) note.textContent = isLate(waiting) ? statusView({ connected: false }) : "";
    if (!isOver(waiting)) return;
    isOpen = true;
    delete page.dataset["waiting"];
  };
};
