import { keysOf } from "@rabbithxle/shared/scene/physical/rules/place";
import type { SentPlace } from "@rabbithxle/shared/scene/physical/types/block";
import type { GameWorld } from "@rabbithxle/shared/scene/physical/types/game-world";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import type { BlockBuilder } from "../../domain/ports/block-builder.js";
import type { PlacePlayer } from "../types/player.js";
import type { SceneUpdates } from "../types/scene.js";

export const createUpdateScene = (
  world: GameWorld,
  builder: BlockBuilder,
  placePlayer: PlacePlayer,
  onShow: () => void,
  onError: (error: unknown) => void,
): SceneUpdates => {
  const building = new Set<string>();
  let kept: ReadonlySet<string> = new Set();
  let next: SentPlace | undefined;
  let arrival: Vector | undefined;

  const showNext = () => {
    if (!next || ![...keysOf(next)].every((key) => world.has(key))) return;
    world.show(next);
    next = undefined;
    world.keep(kept);
    if (arrival) placePlayer(arrival);
    arrival = undefined;
    onShow();
  };

  const build = <T>(key: string, run: () => Promise<T>, add: (built: T) => void) => {
    if (world.has(key) || building.has(key)) return;
    building.add(key);
    run()
      .then((built) => {
        if (kept.has(key)) add(built);
        showNext();
      })
      .catch(onError)
      .finally(() => building.delete(key));
  };

  return {
    prepare({ blocks, backdrops, keep }) {
      kept = new Set(keep);
      blocks.forEach((block) => build(block.key, () => builder.block(block), world.addBlock));
      backdrops.forEach((backdrop) =>
        build(backdrop.key, () => builder.backdrop(backdrop), world.addBackdrop),
      );
      if (!next) world.keep(kept);
    },
    show(place) {
      next = place;
      showNext();
    },
    arrive(position) {
      if (next) arrival = position;
      else placePlayer(position);
    },
  };
};
