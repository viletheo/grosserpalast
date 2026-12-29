import type { SceneHost } from "../../domain/ports/scene-host.js";
import type { SharePlayer } from "../types/ghost.js";
import type { Stage } from "../types/remote.js";

export const createSharePlayer = (
  host: Pick<SceneHost, "move">,
  hear: Stage["hear"],
  onError: (error: unknown) => void,
): SharePlayer => {
  let isSending = false;
  return (view) => {
    if (isSending) return;
    isSending = true;
    host
      .move(view)
      .then(hear)
      .catch(onError)
      .finally(() => {
        isSending = false;
      });
  };
};
