import { createGameWorld } from "@rabbithxle/shared/scene/physical/factories/game-world";
import { createLibrary } from "@rabbithxle/synth/factories/library";
import { createSynth } from "@rabbithxle/synth/factories/synth";
import { createWebSocketTransport } from "@pendular/common/transport/websocket";
import { createFreePlayer } from "../application/use-cases/free-player.js";
import { createButtons } from "../application/use-cases/press-button.js";
import { createMovePlayer } from "../application/use-cases/move-player.js";
import { createPlacePlayer } from "../application/use-cases/place-player.js";
import { createProfile } from "../application/use-cases/rename-player.js";
import { createSendMessage } from "../application/use-cases/send-message.js";
import { createShiftPlayer } from "../application/use-cases/shift-player.js";
import { createSharePlayer } from "../application/use-cases/share-player.js";
import { createUpdateScene } from "../application/use-cases/update-scene.js";
import type { View } from "../application/types/ghost.js";
import { createHand } from "../domain/factories/hand.js";
import { createShownScene } from "../domain/factories/shown-scene.js";
import { createStance } from "../domain/factories/stance.js";
import { createIsOutdated } from "../infrastructure/adapters/page-version.js";
import { createPendularSceneHost } from "../infrastructure/adapters/pendular-scene-host.js";
import { loadSoundFile } from "../infrastructure/adapters/sound-files.js";
import { createTabNameMemory } from "../infrastructure/adapters/tab-name-memory.js";
import { createWorkerBlockBuilder } from "../infrastructure/adapters/worker-block-builder.js";
import { createGame } from "../infrastructure/factories/game.js";
import { createSharpness } from "../infrastructure/factories/sharpness.js";
import { createSoundContext } from "../infrastructure/factories/sound-context.js";
import { createFirstPerson } from "../presentation/controls/first-person.js";
import { createRemoteControl } from "../presentation/controls/remote.js";
import { serveScene } from "../presentation/handlers/scene.js";
import { createCurtain } from "../presentation/views/curtain.js";
import { createGhosts } from "../presentation/views/ghosts.js";
import { createGraphics } from "../presentation/views/graphics.js";
import { createSounds } from "../presentation/views/sounds.js";
import { createReticle } from "../presentation/views/reticle.js";
import { mountOverlay } from "../presentation/ui/overlay.js";
import { pushLine, setConnected, setName } from "../presentation/ui/store.js";

const serverUrl =
  import.meta.env.VITE_SERVER_URL ??
  (import.meta.env.DEV ? "ws://localhost:3000" : location.origin.replace("http", "ws")) + "/scene";
const shareMs = 66;
const canvas = document.querySelector<HTMLCanvasElement>("#game")!;
const overlay = document.querySelector<HTMLElement>("#overlay")!;
const curtain = document.querySelector<HTMLElement>("#curtain")!;

let connected = false;
let view: View | undefined;
let latest: WebSocket | undefined;

const openWorker = () => {
  const worker = new Worker(new URL("./builder.ts", import.meta.url), { type: "module" });
  worker.addEventListener("error", ({ message }) => {
    if (!message) dispatchEvent(new Event("vite:preloadError"));
  });
  return worker;
};
const game = createGame(canvas);
const world = createGameWorld(game);
const builder = createWorkerBlockBuilder(
  Array.from(
    { length: Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 2)) },
    openWorker,
  ),
);
const stance = createStance();
const movePlayer = createMovePlayer(world, stance);
const freePlayer = createFreePlayer(world, stance, () => location.reload());
const firstPerson = createFirstPerson(canvas, game, movePlayer, createShiftPlayer(stance));
const ghosts = createGhosts(game, world.mirror);
const scene = createShownScene();
const graphics = createGraphics(
  game,
  () => performance.timeOrigin + performance.now(),
  world.things.paint,
  scene,
  world.things,
);
const soundContext = createSoundContext(window);
const sounds = createSounds(
  soundContext,
  createSynth(soundContext, createLibrary(soundContext, loadSoundFile, console.error)),
  scene,
  game,
  graphics.moment,
);
const hand = createHand();
canvas.focus();

const showStatus = () => setConnected(connected);
const isOutdated = createIsOutdated(import.meta.url);
const renew = () => {
  isOutdated().then(
    (isOld) => isOld && location.reload(),
    () => undefined,
  );
};

const transport = createWebSocketTransport({
  open(url) {
    const socket = new WebSocket(url);
    latest = socket;
    socket.addEventListener("close", () => {
      connected = false;
      ghosts.clear();
      graphics.clear();
      sounds.clear();
      hand.clear();
      buttons.cancel();
      showStatus();
      setTimeout(join, 1000);
      renew();
    });
    return socket;
  },
});
const host = createPendularSceneHost(transport, serverUrl);
const nickname = createTabNameMemory(sessionStorage);
const profile = createProfile(host, nickname);
const buttons = createButtons(host, hand, graphics, () => view, (error) => {
  if (connected) console.error(error);
});
createRemoteControl(canvas, buttons);
const drawReticle = createReticle(
  document.querySelector<SVGCircleElement>("#reticle circle")!,
  buttons.force,
  () => performance.now(),
);
setName(nickname.read());

let attempts = 0;
const join = () => {
  const attempt = ++attempts;
  host.join().catch((error: unknown) => {
    if (attempt !== attempts) return;
    if (connected) console.error(error);
    else latest?.close();
  });
};

mountOverlay(
  overlay,
  canvas,
  createSendMessage(host),
  profile.rename,
  freePlayer,
  console.error,
);
serveScene(
  transport,
  createUpdateScene(
    world,
    builder,
    createPlacePlayer(stance),
    () => {
      if (!connected) profile.repeat().catch(console.error);
      sessionStorage.removeItem("tries");
      connected = true;
      graphics.reveal();
      showStatus();
    },
    console.error,
  ),
  ghosts.show,
  ghosts.hide,
  (message) => {
    pushLine(message);
    ghosts.say(message);
  },
  graphics.change,
  hand.deal,
  sounds.hear,
  console.error,
);

showStatus();
join();

const sharePlayer = createSharePlayer(host, graphics.hear, (error) => {
  if (connected) console.error(error);
});
setInterval(() => {
  if (connected && view) sharePlayer(view);
}, shareMs);

const engine = game.getEngine();
const sharpen = createSharpness(engine, () => devicePixelRatio);
const raise = createCurtain(document.documentElement, curtain, () =>
  game.meshes.every((mesh) => !mesh.isEnabled() || mesh.isReady(true)),
);
let busy = 0;
engine.runRenderLoop(() => {
  sharpen(engine.getDeltaTime(), busy);
  const began = performance.now();
  const seconds = engine.getDeltaTime() / 1000;
  view = firstPerson.update(seconds);
  const shift = view && world.look(view.position);
  if (shift) view = firstPerson.shift(shift);
  ghosts.update(seconds);
  graphics.update();
  drawReticle();
  sounds.update();
  game.render();
  raise(seconds, connected);
  busy = performance.now() - began;
});
window.addEventListener("resize", () => engine.resize());
