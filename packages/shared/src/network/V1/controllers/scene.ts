import { joinScene, prepareScene, showScene } from "../actions/scene.js";

export class SceneController {
  static join = joinScene;
  static prepare = prepareScene;
  static show = showScene;
}
