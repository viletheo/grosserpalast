import { V1App } from "@rabbithxle/shared/network/V1/app";
import { Consume, Consumer, Consumers } from "@pendular/common";
import type { WebSocketTransport } from "@pendular/common/transport/websocket";
import type { SceneHost } from "../../domain/ports/scene-host.js";

export const createPendularSceneHost = (transport: WebSocketTransport, url: string): SceneHost => {
  class SceneConsumer {
    static join = Consume.from(V1App)(({ Scene }) => Scene.join);
    static move = Consume.from(V1App)(({ Players }) => Players.move);
    static say = Consume.from(V1App)(({ Chat }) => Chat.send);
  }
  const server = Consumers.of(
    Consumer(V1App, { transport, peer: { id: "server", url }, timeoutMs: 5_000 })(SceneConsumer),
  );
  return {
    async join() {
      await server.join({});
    },
    async move({ position: [x, y, z], turn, tilt }) {
      await server.move({ position: [x, y, z], turn, tilt });
    },
    async say(text) {
      await server.say({ text });
    },
  };
};
