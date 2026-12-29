import type { Animation } from "@babylonjs/core/Animations/animation.js";
import type { Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import type { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import type { Finish } from "@rabbithxle/shared/scene/physical/types/form";
import type { ShownLight } from "@rabbithxle/shared/scene/physical/types/spot-light";
import type { Bend } from "@rabbithxle/shared/scene/space/types/bend";
import type { Turning } from "@rabbithxle/shared/scene/space/types/motion";

export type DrawnNode = {
  readonly pivot: TransformNode;
  readonly turn: Quaternion;
};

export type Batch = {
  readonly finish: Finish;
  readonly positions: number[];
  readonly normals: number[];
  readonly uvs: number[];
  readonly colors: number[];
  readonly indices: number[];
};

export type Clip = {
  readonly animation: Animation;
  readonly since: number;
  readonly until: number;
};

export type DrawnAngle = {
  readonly node: DrawnNode;
  readonly axis: Turning["axis"];
  readonly angle: Clip;
};

export type Joining = {
  readonly since: number;
  readonly shift: Vector3;
  readonly turn: Quaternion;
  readonly bends: readonly Bend[];
};

export type DrawnFamily = {
  readonly nodes: ReadonlyMap<number, DrawnNode>;
  readonly meshes: readonly { readonly mesh: Mesh; readonly finish: Finish }[];
  readonly middle: Vector3;
  readonly lit: ShownLight;
};

export type DrawnGraphic = DrawnFamily & {
  readonly bends: readonly Bend[];
  readonly soft: number;
  readonly places: Clip;
  readonly turns: Clip;
  readonly angles: readonly DrawnAngle[];
  readonly joining?: Joining;
};
