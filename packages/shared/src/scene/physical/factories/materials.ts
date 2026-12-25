import { Constants } from "@babylonjs/core/Engines/constants.js";
import type { Material } from "@babylonjs/core/Materials/material.js";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js";
import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData.js";
import type { Scene as GameScene } from "@babylonjs/core/scene.js";
import { CITY } from "../constants/outdoors.js";
import { DAY_FRAGMENT, NIGHT_FRAGMENT, SKY_VERTEX } from "../constants/skies.js";
import {
  ceilingPattern,
  colored,
  greyscale,
  groundPattern,
  leavesPattern,
  rockPattern,
  slabPattern,
  windowsPattern,
} from "../rules/pixels.js";
import type { MeshData } from "../types/mesh.js";
import type { Pattern } from "../types/pattern.js";
import type { VisiblePart } from "../types/surface.js";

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

export const createMaterials = (game: GameScene): Record<VisiblePart, Material> => {
  const shades = (pattern: Pattern) =>
    createTexture(game, 256, 256, greyscale(256, 256, pattern));
  const create = (name: VisiblePart, texture?: RawTexture) => {
    const material = new StandardMaterial(name, game);
    material.disableLighting = true;
    material.emissiveColor = Color3.White();
    if (texture) material.diffuseTexture = texture;
    material.freeze();
    return material;
  };
  return {
    floor: create("floor", createTexture(game, 256, 512, greyscale(256, 512, slabPattern()))),
    ceiling: create("ceiling", shades(ceilingPattern())),
    ground: create("ground", shades(groundPattern())),
    leaves: create("leaves", shades(leavesPattern())),
    rock: create("rock", shades(rockPattern())),
    windows: create(
      "windows",
      createTexture(game, 256, 256, colored(256, 256, windowsPattern(CITY.repeat))),
    ),
    plain: create("plain"),
    shade: create("shade"),
    day: createSky("day", DAY_FRAGMENT, game),
    night: createSky("night", NIGHT_FRAGMENT, game),
  };
};

export const createMesh = (
  name: string,
  { part, blends, positions, colors, uvs, indices }: MeshData,
  materials: Record<VisiblePart, Material>,
  game: GameScene,
): Mesh => {
  const data = new VertexData();
  data.positions = positions;
  data.colors = colors;
  data.uvs = uvs;
  data.indices = indices;
  const mesh = new Mesh(name, game);
  data.applyToMesh(mesh);
  mesh.material = materials[part];
  mesh.hasVertexAlpha = blends || part === "shade";
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();
  return mesh;
};
