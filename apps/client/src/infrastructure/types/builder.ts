import type { SentBackdrop, SentBlock } from "@rabbithxle/shared/scene/physical/types/block";
import type { BuiltBackdrop, BuiltBlock } from "@rabbithxle/shared/scene/physical/types/mesh";

export type Order =
  | { readonly id: number; readonly block: SentBlock }
  | { readonly id: number; readonly backdrop: SentBackdrop };

export type Delivery = {
  readonly id: number;
  readonly built?: BuiltBlock | BuiltBackdrop;
  readonly error?: string;
};
