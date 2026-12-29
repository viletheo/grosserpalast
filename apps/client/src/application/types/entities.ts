import type { SentChange } from "@rabbithxle/shared/scene/physical/types/graphic";

export type ChangeEntities = (change: SentChange) => void;

export type { ShownScene, Touched } from "../../domain/types/shown-scene.js";
