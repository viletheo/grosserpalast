import type { Buttons } from "../../application/types/remote.js";
import { BUTTON_KEYS } from "../constants/remote.js";

export const createRemoteControl = (canvas: HTMLElement, { down, up, cancel }: Buttons) => {
  canvas.addEventListener("keydown", (event) => {
    const button = BUTTON_KEYS.get(event.code);
    if (!button || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (!event.repeat) down(button);
  });
  window.addEventListener("keyup", ({ code }) => {
    const button = BUTTON_KEYS.get(code);
    if (button) up(button);
  });
  window.addEventListener("blur", cancel);
};
