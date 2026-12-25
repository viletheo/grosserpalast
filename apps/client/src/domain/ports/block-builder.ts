import type { SentBackdrop, SentBlock } from "@rabbithxle/shared/scene/physical/types/block";
import type { BuiltBackdrop, BuiltBlock } from "@rabbithxle/shared/scene/physical/types/mesh";

export type BlockBuilder = {
  block(block: SentBlock): Promise<BuiltBlock>;
  backdrop(backdrop: SentBackdrop): Promise<BuiltBackdrop>;
};
