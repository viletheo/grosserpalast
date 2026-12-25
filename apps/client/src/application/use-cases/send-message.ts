import type { SceneHost } from "../../domain/ports/scene-host.js";
import type { SendMessage } from "../types/chat.js";

export const createSendMessage =
  (host: SceneHost): SendMessage =>
  (text) =>
    host.say(text);
