import { V1App } from "@rabbithxle/shared/network/V1/app";
import { Empty } from "@rabbithxle/shared/network/V1/schemas/empty";
import { Provide, Provider, Schema } from "@pendular/common";
import type { WebSocketTransport } from "@pendular/common/transport/websocket";
import type { ShowMessage } from "../../application/types/chat.js";
import type { HidePlayer, ShowPlayer } from "../../application/types/ghost.js";
import type { SceneUpdates } from "../../application/types/scene.js";
import type { ChangeEntities } from "../../application/types/entities.js";
import type { HearPlace } from "../../application/types/hearing.js";
import type { DealHand } from "../../application/types/remote.js";

export const serveScene = (
  transport: WebSocketTransport,
  updates: SceneUpdates,
  showPlayer: ShowPlayer,
  hidePlayer: HidePlayer,
  showMessage: ShowMessage,
  changeEntities: ChangeEntities,
  dealHand: DealHand,
  hearPlace: HearPlace,
  onError: (error: unknown) => void,
) => {
  class SceneProvider {
    static prepare = Provide.from(V1App)(({ Scene }) => Scene.prepare).handle((_peer, input) => {
      updates.prepare(input);
      return { schema: Schema.of(V1App, Empty), value: {} };
    });
    static showPlace = Provide.from(V1App)(({ Scene }) => Scene.show).handle((_peer, input) => {
      updates.show(input);
      return { schema: Schema.of(V1App, Empty), value: {} };
    });
    static place = Provide.from(V1App)(({ Players }) => Players.place).handle(
      (_peer, { position }) => {
        updates.arrive(position);
        return { schema: Schema.of(V1App, Empty), value: {} };
      },
    );
    static show = Provide.from(V1App)(({ Players }) => Players.show).handle((_peer, player) => {
      showPlayer(player);
      return { schema: Schema.of(V1App, Empty), value: {} };
    });
    static hide = Provide.from(V1App)(({ Players }) => Players.hide).handle((_peer, { id }) => {
      hidePlayer(id);
      return { schema: Schema.of(V1App, Empty), value: {} };
    });
    static change = Provide.from(V1App)(({ Entities }) => Entities.change).handle(
      (_peer, change) => {
        changeEntities(change);
        return { schema: Schema.of(V1App, Empty), value: {} };
      },
    );
    static deal = Provide.from(V1App)(({ Remote }) => Remote.deal).handle((_peer, hand) => {
      dealHand(hand);
      return { schema: Schema.of(V1App, Empty), value: {} };
    });
    static hear = Provide.from(V1App)(({ Sound }) => Sound.hear).handle((_peer, hearing) => {
      hearPlace(hearing);
      return { schema: Schema.of(V1App, Empty), value: {} };
    });
    static say = Provide.from(V1App)(({ Chat }) => Chat.show).handle((_peer, message) => {
      showMessage(message);
      return { schema: Schema.of(V1App, Empty), value: {} };
    });
  }
  return Provider(V1App, { transport, onError })(SceneProvider);
};
