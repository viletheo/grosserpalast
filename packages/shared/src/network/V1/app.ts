import { Application } from "@pendular/common";
import { ChatController } from "./controllers/chat.js";
import { PlayersController } from "./controllers/players.js";
import { SceneController } from "./controllers/scene.js";
import { codec } from "./encoding/codec.js";

export const V1App = Application()(
  class NetworkV1 {
    static codec = codec;
    static controllers = { Scene: SceneController, Players: PlayersController, Chat: ChatController };
  },
);
