import type { Vector } from "../../space/types/vector.js";
import type { Hour, SceneryName } from "./outdoors.js";
import type { VisiblePart } from "./surface.js";

export type MeshData = {
  readonly part: VisiblePart;
  readonly blends: boolean;
  readonly positions: Float32Array;
  readonly colors: Float32Array;
  readonly uvs: Float32Array;
  readonly indices: Uint32Array;
};

export type Solid = {
  readonly triangles: Float32Array;
  readonly cells: Int32Array;
  readonly starts: Int32Array;
  readonly items: Int32Array;
};

export type BuiltBlock = {
  readonly key: string;
  readonly meshes: readonly MeshData[];
  readonly solid: Solid;
};

export type CrowdData = {
  readonly name: SceneryName;
  readonly matrices: Float32Array;
  readonly tints: Float32Array;
};

export type BuiltBackdrop = {
  readonly key: string;
  readonly hour: Hour;
  readonly meshes: readonly MeshData[];
  readonly crowds: readonly CrowdData[];
};

export type Triangle = readonly [Vector, Vector, Vector];
