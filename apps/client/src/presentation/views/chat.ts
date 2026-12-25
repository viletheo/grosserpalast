import type { ShowMessage } from "../../application/types/chat.js";
import { playerIdView } from "./player-id.js";

export const createChatView =
  (list: HTMLElement): ShowMessage =>
  ({ id, text }) => {
    const [line, author] = [document.createElement("li"), document.createElement("b")];
    author.textContent = playerIdView(id);
    line.append(author, ` ${text}`);
    list.append(line);
    while (list.children.length > 50) list.firstElementChild?.remove();
    list.scrollTop = list.scrollHeight;
  };
