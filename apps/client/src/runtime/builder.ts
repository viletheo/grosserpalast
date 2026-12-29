import { buildBlock, buildSentBackdrop } from "@rabbithxle/shared/scene/physical/rules/block";
import { buffersOf } from "../infrastructure/mappers/buffers.js";
import type { Delivery, Order } from "../infrastructure/types/builder.js";

const known = new Set<string>();

const worker = self as unknown as {
  onmessage: (event: MessageEvent<Order>) => void;
  postMessage(delivery: Delivery, buffers: Transferable[]): void;
};

worker.onmessage = ({ data }) => {
  try {
    const built = "block" in data ? buildBlock(data.block, known) : buildSentBackdrop(data.backdrop);
    worker.postMessage({ id: data.id, built }, buffersOf(built));
  } catch (error) {
    worker.postMessage({ id: data.id, error: String(error) }, []);
  }
};
