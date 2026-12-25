import type { BuiltBackdrop, BuiltBlock } from "@rabbithxle/shared/scene/physical/types/mesh";

export const buffersOf = (built: BuiltBlock | BuiltBackdrop): Transferable[] =>
  [
    ...built.meshes.flatMap(({ positions, colors, uvs, indices }) => [
      positions,
      colors,
      uvs,
      indices,
    ]),
    ...("solid" in built ? Object.values(built.solid) : []),
    ...("crowds" in built ? built.crowds.flatMap(({ matrices, tints }) => [matrices, tints]) : []),
  ].map(({ buffer }) => buffer as ArrayBuffer);
