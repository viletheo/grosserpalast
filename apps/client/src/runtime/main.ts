import { createGameWorld } from "@rabbithxle/shared/scene/physical/factories/game-world";
import { createWebSocketTransport } from "@pendular/common/transport/websocket";
import { createMovePlayer } from "../application/use-cases/move-player.js";
import { createPlacePlayer } from "../application/use-cases/place-player.js";
import { createSendMessage } from "../application/use-cases/send-message.js";
import { createSharePlayer } from "../application/use-cases/share-player.js";
import { createUpdateScene } from "../application/use-cases/update-scene.js";
import type { View } from "../application/types/ghost.js";
import { createStance } from "../domain/factories/stance.js";
import { createPendularSceneHost } from "../infrastructure/adapters/pendular-scene-host.js";
import { createWorkerBlockBuilder } from "../infrastructure/adapters/worker-block-builder.js";
import { createGame } from "../infrastructure/factories/game.js";
import { createChatInput } from "../presentation/controls/chat.js";
import { createFirstPerson } from "../presentation/controls/first-person.js";
import { serveScene } from "../presentation/handlers/scene.js";
import { createChatView } from "../presentation/views/chat.js";
import { createGhosts } from "../presentation/views/ghosts.js";
import { statusView } from "../presentation/views/status.js";

const serverUrl =
  import.meta.env.VITE_SERVER_URL ??
  (import.meta.env.DEV ? "ws://localhost:3000" : location.origin.replace("http", "ws")) + "/scene";
const shareMs = 66;
const canvas = document.querySelector<HTMLCanvasElement>("#game")!;
const messages = document.querySelector<HTMLElement>("#messages")!;
const input = document.querySelector<HTMLInputElement>("#message")!;
const status = document.querySelector<HTMLElement>("#status")!;

let connected = false;
let view: View | undefined;
let latest: WebSocket | undefined;

const game = createGame(canvas);
const world = createGameWorld(game);
const builder = createWorkerBlockBuilder(
  new Worker(new URL("./builder.ts", import.meta.url), { type: "module" }),
);
const stance = createStance();
const movePlayer = createMovePlayer(world, stance);
const updateFirstPerson = createFirstPerson(canvas, game, movePlayer);
const ghosts = createGhosts(game);
const showMessage = createChatView(messages);
canvas.focus();

const showStatus = () => {
  status.textContent = statusView({ connected });
};

const transport = createWebSocketTransport({
  open(url) {
    const socket = new WebSocket(url);
    latest = socket;
    socket.addEventListener("close", () => {
      connected = false;
      ghosts.clear();
      showStatus();
      setTimeout(join, 1000);
    });
    return socket;
  },
});
const host = createPendularSceneHost(transport, serverUrl);

const join = () => {
  host.join().catch((error: unknown) => {
    if (connected) console.error(error);
    else latest?.close();
  });
};

createChatInput(canvas, input, createSendMessage(host), console.error);
serveScene(
  transport,
  createUpdateScene(
    world,
    builder,
    createPlacePlayer(stance),
    () => {
      connected = true;
      showStatus();
    },
    console.error,
  ),
  ghosts.show,
  ghosts.hide,
  (message) => {
    showMessage(message);
    ghosts.say(message);
  },
  console.error,
);

showStatus();
join();

const sharePlayer = createSharePlayer(host, (error) => {
  if (connected) console.error(error);
});
setInterval(() => {
  if (connected && view) sharePlayer(view);
}, shareMs);

const engine = game.getEngine();
engine.runRenderLoop(() => {
  const seconds = engine.getDeltaTime() / 1000;
  view = updateFirstPerson(seconds);
  if (view) world.look(view.position);
  ghosts.update(seconds);
  game.render();
});
window.addEventListener("resize", () => engine.resize());
