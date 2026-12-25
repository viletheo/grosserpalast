import type { SceneHost } from "../../domain/ports/scene-host.js";
import type { SharePlayer } from "../types/ghost.js";

export const createSharePlayer = (
  host: SceneHost,
  onError: (error: unknown) => void,
): SharePlayer => {
  let isSending = false;
  return (view) => {
    if (isSending) return;
    isSending = true;
    host
      .move(view)
      .catch(onError)
      .finally(() => {
        isSending = false;
      });
  };
};
