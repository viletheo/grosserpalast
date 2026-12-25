import type { SendMessage } from "../../application/types/chat.js";

export const createChatInput = (
  canvas: HTMLCanvasElement,
  input: HTMLInputElement,
  sendMessage: SendMessage,
  onError: (error: unknown) => void,
): void => {
  canvas.addEventListener("keydown", (event) => {
    if (event.code !== "Enter" && event.code !== "NumpadEnter") return;
    event.preventDefault();
    input.focus();
  });
  input.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Escape") canvas.focus();
    if (event.key !== "Enter") return;
    const text = input.value.trim();
    input.value = "";
    canvas.focus();
    if (text === "") return;
    sendMessage(text).catch((error: unknown) => {
      if (input.value === "") input.value = text;
      onError(error);
    });
  });
};
