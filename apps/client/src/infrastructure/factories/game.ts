import { Engine } from "@babylonjs/core/Engines/engine.js";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight.js";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight.js";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color.js";
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { Scene } from "@babylonjs/core/scene.js";

export const createGame = (canvas: HTMLCanvasElement): Scene => {
  const game = new Scene(new Engine(canvas, true, { powerPreference: "high-performance", stencil: false }));
  game.clearColor = Color4.FromHexString("#0b0d11ff");

  const sky = new HemisphericLight("sky", Vector3.Up(), game);
  sky.intensity = 0.75;
  sky.groundColor = Color3.FromHexString("#6b7a6a");
  const sun = new DirectionalLight("sun", new Vector3(-0.5, -1, 0.6), game);
  sun.intensity = 0.6;

  return game;
};
