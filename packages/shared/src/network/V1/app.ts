import { Application } from "@pendular/common";
import { ChatController } from "./controllers/chat.js";
import { EntitiesController } from "./controllers/entities.js";
import { PlayersController } from "./controllers/players.js";
import { ProfileController } from "./controllers/profile.js";
import { RemoteController } from "./controllers/remote.js";
import { SceneController } from "./controllers/scene.js";
import { SoundController } from "./controllers/sound.js";
import { codec } from "./encoding/codec.js";

export const V1App = Application()(
  class NetworkV1 {
    static codec = codec;
    static controllers = {
      Scene: SceneController,
      Players: PlayersController,
      Entities: EntitiesController,
      Chat: ChatController,
      Profile: ProfileController,
      Remote: RemoteController,
      Sound: SoundController,
    };
  },
);
