import type { BuiltBackdrop, BuiltBlock } from "@rabbithxle/shared/scene/physical/types/mesh";
import type { BlockBuilder } from "../../domain/ports/block-builder.js";
import type { Delivery, Order } from "../types/builder.js";

export const createWorkerBlockBuilder = (worker: Worker): BlockBuilder => {
  const waiting = new Map<number, (delivery: Delivery) => void>();
  let last = 0;
  worker.addEventListener("message", ({ data }: MessageEvent<Delivery>) => {
    waiting.get(data.id)?.(data);
    waiting.delete(data.id);
  });

  const send = <T extends BuiltBlock | BuiltBackdrop>(orderOf: (id: number) => Order) =>
    new Promise<T>((resolve, reject) => {
      last += 1;
      waiting.set(last, ({ built, error }) =>
        built ? resolve(built as T) : reject(new Error(error)),
      );
      worker.postMessage(orderOf(last));
    });

  return {
    block: (block) => send<BuiltBlock>((id) => ({ id, block })),
    backdrop: (backdrop) => send<BuiltBackdrop>((id) => ({ id, backdrop })),
  };
};
