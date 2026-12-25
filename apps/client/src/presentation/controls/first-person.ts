import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera.js";
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import type { Scene } from "@babylonjs/core/scene.js";
import type { View } from "../../application/types/ghost.js";
import type { MovePlayer } from "../../application/types/player.js";
import { FIRST_PERSON, KEYS } from "../constants/first-person.js";

export const createFirstPerson = (
  canvas: HTMLCanvasElement,
  game: Scene,
  movePlayer: MovePlayer,
): ((seconds: number) => View | undefined) => {
  const camera = new FreeCamera("camera", Vector3.Zero(), game);
  camera.fov = FIRST_PERSON.view;
  camera.minZ = FIRST_PERSON.nearest;
  camera.inputs.clear();

  const pressed = new Set<string>();
  let [turn, tilt] = [0, 0];
  const isHeld = (key: string) => (pressed.has(key) ? 1 : 0);
  const known = new Set<string>(Object.values(KEYS));

  canvas.addEventListener("keydown", (event) => {
    if (!known.has(event.code)) return;
    event.preventDefault();
    pressed.add(event.code);
  });
  window.addEventListener("keyup", (event) => pressed.delete(event.code));
  window.addEventListener("blur", () => pressed.clear());
  canvas.addEventListener("click", () => {
    canvas.focus();
    if (document.pointerLockElement === canvas) return;
    Promise.resolve(canvas.requestPointerLock()).catch(() => undefined);
  });
  canvas.addEventListener("pointermove", ({ movementX, movementY, buttons }) => {
    if (document.pointerLockElement !== canvas && buttons === 0) return;
    const { sensitivity, steepest } = FIRST_PERSON;
    turn += movementX * sensitivity;
    tilt = Math.min(steepest, Math.max(-steepest, tilt + movementY * sensitivity));
  });

  return (seconds) => {
    const eyes = movePlayer(
      {
        side: isHeld(KEYS.right) - isHeld(KEYS.left),
        ahead: isHeld(KEYS.ahead) - isHeld(KEYS.back),
        turn,
        runs: pressed.has(KEYS.run),
        jumps: pressed.has(KEYS.jump),
      },
      seconds,
    );
    camera.rotation.set(tilt, turn, 0);
    if (!eyes) return undefined;
    camera.position.set(...eyes);
    return { position: eyes, turn, tilt };
  };
};
