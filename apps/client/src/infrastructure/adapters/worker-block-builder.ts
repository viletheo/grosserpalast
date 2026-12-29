import type { BuiltBackdrop, BuiltBlock } from "@rabbithxle/shared/scene/physical/types/mesh";
import type { BlockBuilder } from "../../domain/ports/block-builder.js";
import type { Delivery, Order } from "../types/builder.js";

export const createWorkerBlockBuilder = (workers: readonly Worker[]): BlockBuilder => {
  const waiting = new Map<number, (delivery: Delivery) => void>();
  const busy = new Map(workers.map((worker) => [worker, 0]));
  let last = 0;
  workers.forEach((worker) =>
    worker.addEventListener("message", ({ data }: MessageEvent<Delivery>) => {
      busy.set(worker, (busy.get(worker) ?? 1) - 1);
      waiting.get(data.id)?.(data);
      waiting.delete(data.id);
    }),
  );

  const send = <T extends BuiltBlock | BuiltBackdrop>(orderOf: (id: number) => Order) =>
    new Promise<T>((resolve, reject) => {
      last += 1;
      waiting.set(last, ({ built, error }) =>
        built ? resolve(built as T) : reject(new Error(error)),
      );
      const [worker] = [...busy].sort(([, first], [, second]) => first - second)[0] ?? [];
      if (!worker) return;
      busy.set(worker, (busy.get(worker) ?? 0) + 1);
      worker.postMessage(orderOf(last));
    });

  return {
    block: (block) => send<BuiltBlock>((id) => ({ id, block })),
    backdrop: (backdrop) => send<BuiltBackdrop>((id) => ({ id, backdrop })),
  };
};
