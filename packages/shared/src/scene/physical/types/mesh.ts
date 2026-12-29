import type { Vector } from "../../space/types/vector.js";
import type { SentPane } from "./block.js";
import type { BuiltDaylight } from "./daylight.js";
import type { Climate, SceneryName } from "./outdoors.js";
import type { PlantCrowd } from "./plant.js";
import type { LightSource } from "./spot-light.js";
import type { VisiblePart } from "./surface.js";

export type MeshData = {
  readonly part: VisiblePart;
  readonly blends: boolean;
  readonly positions: Float32Array;
  readonly colors: Float32Array;
  readonly uvs: Float32Array;
  readonly indices: Uint32Array;
  readonly normals?: Float32Array;
  readonly lights?: Float32Array;
  readonly ways?: Float32Array;
};

export type Solid = {
  readonly triangles: Float32Array;
  readonly cells: Int32Array;
  readonly starts: Int32Array;
  readonly items: Int32Array;
};

export type PlantPrototype = {
  readonly key: string;
  readonly meshes: readonly MeshData[];
  readonly far: readonly MeshData[];
};

export type BuiltBlock = {
  readonly key: string;
  readonly meshes: readonly MeshData[];
  readonly solid: Solid;
  readonly panes?: readonly SentPane[];
  readonly plants?: readonly PlantCrowd[];
  readonly prototypes?: readonly PlantPrototype[];
  readonly auras?: readonly (readonly number[])[];
  readonly daylight?: BuiltDaylight;
  readonly source?: LightSource;
};

export type CrowdData = {
  readonly name: SceneryName;
  readonly matrices: Float32Array;
  readonly tints: Float32Array;
};

export type BuiltBackdrop = {
  readonly key: string;
  readonly climate: Climate;
  readonly meshes: readonly MeshData[];
  readonly solid: Solid;
  readonly crowds: readonly CrowdData[];
};

export type Triangle = readonly [Vector, Vector, Vector];
