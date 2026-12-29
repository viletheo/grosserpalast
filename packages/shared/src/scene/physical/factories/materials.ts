import { Constants } from "@babylonjs/core/Engines/constants.js";
import type { Material } from "@babylonjs/core/Materials/material.js";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js";
import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData.js";
import type { Scene as GameScene } from "@babylonjs/core/scene.js";
import { SKIES, SKY_VERTEX } from "../constants/skies.js";
import { SKINS } from "../constants/skins.js";
import { TEXTURES } from "../constants/textures.js";
import { packed } from "../rules/clumps.js";
import type { MeshData } from "../types/mesh.js";
import type { Climate } from "../types/outdoors.js";
import type { Texture } from "../types/pattern.js";
import type { SkinName, TextureName, VisiblePart } from "../types/surface.js";
import type { Clump } from "../types/plant.js";
import { NO_PANES } from "../rules/spot-light.js";
import type { PaneTable } from "../types/spot-light.js";
import type { SkinMaterials } from "./skins.js";

export type PaintedPart = Exclude<VisiblePart, SkinName>;

export const createTexture = (
  game: GameScene,
  width: number,
  height: number,
  pixels: Uint8Array,
): RawTexture => {
  const texture = RawTexture.CreateRGBATexture(
    pixels,
    width,
    height,
    game,
    true,
    false,
    Constants.TEXTURE_TRILINEAR_SAMPLINGMODE,
  );
  texture.wrapU = Constants.TEXTURE_WRAP_ADDRESSMODE;
  texture.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE;
  texture.anisotropicFilteringLevel = 8;
  return texture;
};

export const createSky = (name: string, fragmentSource: string, game: GameScene): ShaderMaterial => {
  const sky = new ShaderMaterial(
    name,
    game,
    { vertexSource: SKY_VERTEX, fragmentSource },
    { attributes: ["position"], uniforms: ["world", "viewProjection", "cameraPosition"] },
  );
  sky.backFaceCulling = true;
  return sky;
};

export const createMaterials = (game: GameScene): Record<PaintedPart, Material> => {
  const create = (name: string, texture?: RawTexture) => {
    const material = new StandardMaterial(name, game);
    material.disableLighting = true;
    material.emissiveColor = Color3.White();
    if (texture) material.diffuseTexture = texture;
    material.freeze();
    return material;
  };
  const skies: Record<string, Material> = Object.fromEntries(
    Object.entries(SKIES).map(([name, source]) => [name, createSky(name, source, game)]),
  );
  const textures: readonly (readonly [string, Texture])[] = Object.entries(TEXTURES);
  return {
    ...(skies as Record<Climate, Material>),
    ...(Object.fromEntries(
      textures.map(([name, { width, height, pixels }]) => [
        name,
        create(name, createTexture(game, width, height, pixels())),
      ]),
    ) as Record<TextureName, StandardMaterial>),
    plain: create("plain"),
    shade: create("shade"),
  };
};

const SOWN = [
  { kind: "matrix", from: "matrices", size: 16 },
  { kind: "instanceTint", from: "tints", size: 3 },
  { kind: "instanceLight", from: "lights", size: 3 },
] as const;

const joined = (parts: readonly Float32Array[]): Float32Array => {
  const whole = new Float32Array(parts.reduce((sum, { length }) => sum + length, 0));
  parts.reduce((at, part) => {
    whole.set(part, at);
    return at + part.length;
  }, 0);
  return whole;
};

const joinedIndices = (parts: readonly MeshData[]): Uint32Array => {
  const whole = new Uint32Array(parts.reduce((sum, { indices }) => sum + indices.length, 0));
  parts.reduce(
    ([at, base], { indices, positions }) => {
      indices.forEach((own, index) => {
        whole[at + index] = own + base;
      });
      return [at + indices.length, base + positions.length / 3] as const;
    },
    [0, 0] as readonly [number, number],
  );
  return whole;
};

export const createMesh = (
  name: string,
  { part, blends, positions, colors, uvs, indices }: MeshData,
  materials: Record<PaintedPart, Material>,
  game: GameScene,
): Mesh => {
  const data = new VertexData();
  data.positions = positions;
  data.colors = colors;
  data.uvs = uvs;
  data.indices = indices;
  const mesh = new Mesh(name, game);
  data.applyToMesh(mesh);
  mesh.material = materials[part as PaintedPart];
  mesh.hasVertexAlpha = blends || part === "shade";
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();
  return mesh;
};

export const createSkinMesh = (
  name: string,
  { part, blends, positions, colors, uvs, indices, normals, lights, ways }: MeshData,
  skins: SkinMaterials,
  game: GameScene,
  panes: PaneTable = NO_PANES,
): Mesh => {
  const skin = part as SkinName;
  const { mode }: { readonly mode: string } = SKINS[skin];
  const data = new VertexData();
  data.positions = positions;
  data.colors = colors;
  data.uvs = uvs;
  data.indices = indices;
  data.normals = normals ?? null;
  const mesh = new Mesh(name, game);
  data.applyToMesh(mesh);
  mesh.setVerticesData("light", lights ?? new Float32Array((positions.length / 3) * 4), false, 4);
  mesh.setVerticesData("way", ways ?? new Float32Array(positions.length), false, 3);
  mesh.material = skins.of(skin, blends);
  mesh.hasVertexAlpha = false;
  mesh.isPickable = false;
  mesh.metadata = { skin, panes, casts: !blends && (mode === "cut" || mode === "leaf") };
  mesh.freezeWorldMatrix();
  return mesh;
};

export const createFirstMesh = (
  meshes: readonly MeshData[],
  skins: SkinMaterials,
  game: GameScene,
): Mesh | undefined => {
  const solid = meshes.filter(({ part, blends, lights }) => lights && !blends && SKINS[part as SkinName]?.mode === "solid");
  const [any] = solid;
  if (!any) return undefined;
  const data = new VertexData();
  data.positions = joined(solid.map(({ positions }) => positions));
  data.indices = joinedIndices(solid);
  const first = new Mesh("first", game);
  data.applyToMesh(first);
  first.material = skins.first();
  first.isPickable = false;
  first.metadata = { first: true, casts: true, skin: any.part };
  first.freezeWorldMatrix();
  return first;
};

export const createSownMesh = (
  name: string,
  data: MeshData,
  skins: SkinMaterials,
  game: GameScene,
  isCasting: boolean,
): Mesh => {
  const mesh = createSkinMesh(name, data, skins, game);
  mesh.material = skins.of(data.part as SkinName, false, true);
  mesh.metadata = { skin: data.part, crowd: true, isCasting };
  mesh.doNotSyncBoundingInfo = true;
  mesh.alwaysSelectAsActiveMesh = true;
  if (isCasting) mesh.layerMask = 0;
  mesh.setEnabled(false);
  return mesh;
};

export const sow = (meshes: readonly Mesh[], clumps: readonly Clump[]): void => {
  meshes.forEach((mesh) => mesh.setEnabled(clumps.length > 0));
  if (clumps.length === 0) return;
  SOWN.forEach(({ kind, from, size }) => {
    const own = meshes.filter(({ metadata }) => kind === "matrix" || !metadata.isCasting);
    if (own.length === 0) return;
    const data = packed(clumps, from, size);
    own.forEach((mesh) => mesh.thinInstanceSetBuffer(kind, data, size, true));
  });
};
