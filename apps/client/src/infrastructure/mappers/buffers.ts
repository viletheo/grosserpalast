import type { BuiltBackdrop, BuiltBlock } from "@rabbithxle/shared/scene/physical/types/mesh";

export const buffersOf = (built: BuiltBlock | BuiltBackdrop): Transferable[] =>
  [
    ...[
      ...built.meshes,
      ...("prototypes" in built ? (built.prototypes ?? []).flatMap(({ meshes, far }) => [...meshes, ...far]) : []),
      ...("daylight" in built && built.daylight
        ? [...built.daylight.lit, ...built.daylight.casters]
        : []),
    ].flatMap(({ positions, colors, uvs, indices, normals, lights, ways }) => [
      positions,
      colors,
      uvs,
      indices,
      ...[normals, lights, ways].flatMap((own) => own ?? []),
    ]),
    ...("plants" in built
      ? (built.plants ?? []).flatMap(({ matrices, tints, lights }) => [matrices, tints, lights])
      : []),
    ...("solid" in built ? Object.values(built.solid) : []),
    ...("crowds" in built ? built.crowds.flatMap(({ matrices, tints }) => [matrices, tints]) : []),
  ].map(({ buffer }) => buffer as ArrayBuffer);
