import { V1App } from "@rabbithxle/shared/network/V1/app";
import { Consume, Consumer, Consumers } from "@pendular/common";
import type { WebSocketTransport } from "@pendular/common/transport/websocket";
import type { Eyes } from "@rabbithxle/shared/scene/space/types/look";
import type { SceneHost } from "../../domain/ports/scene-host.js";

type SentEyes = Omit<Eyes, "position"> & { position: [number, number, number] };

const sentEyes = ({ position: [x, y, z], turn, tilt }: Eyes): SentEyes => ({
  position: [x, y, z],
  turn,
  tilt,
});

export const createPendularSceneHost = (transport: WebSocketTransport, url: string): SceneHost => {
  class SceneConsumer {
    static join = Consume.from(V1App)(({ Scene }) => Scene.join);
    static move = Consume.from(V1App)(({ Players }) => Players.move);
    static say = Consume.from(V1App)(({ Chat }) => Chat.send);
    static rename = Consume.from(V1App)(({ Profile }) => Profile.rename);
    static press = Consume.from(V1App)(({ Remote }) => Remote.press);
  }
  const server = Consumers.of(
    Consumer(V1App, { transport, peer: { id: "server", url }, timeoutMs: 10_000 })(SceneConsumer),
  );
  return {
    async join() {
      await server.join({});
    },
    async move(view) {
      const { value } = await server.move(sentEyes(view));
      return value.at;
    },
    async say(text) {
      await server.say({ text });
    },
    async rename(name) {
      await server.rename({ name });
    },
    async press({ eyes, ...signal }) {
      await server.press({ ...signal, ...(eyes && { eyes: sentEyes(eyes) }) });
    },
  };
};
