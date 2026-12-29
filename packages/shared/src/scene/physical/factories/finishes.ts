import { Constants } from "@babylonjs/core/Engines/constants.js";
import type { Material } from "@babylonjs/core/Materials/material.js";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial.js";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture.js";
import { ProceduralTexture } from "@babylonjs/core/Materials/Textures/Procedurals/proceduralTexture.js";
import { RawCubeTexture } from "@babylonjs/core/Materials/Textures/rawCubeTexture.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { CubeMapToSphericalPolynomialTools } from "@babylonjs/core/Misc/HighDynamicRange/cubemapToSphericalPolynomial.js";
import type { Scene as GameScene } from "@babylonjs/core/scene.js";
import { FINISHES, MAPS, NOISE, SHADE, STAMP, STUDIO } from "../constants/finishes.js";
import { studioFace } from "../rules/studio.js";
import type { Finishes, FinishLook } from "../types/finish.js";
import type { Finish } from "../types/form.js";
import { createTexture } from "./materials.js";

export const createStudio = (game: GameScene): RawCubeTexture => {
  const { pixels, level } = STUDIO;
  const [right, left, up, down, front, back] = [0, 1, 2, 3, 4, 5].map((face) =>
    studioFace(face, pixels),
  ) as [Uint8Array, Uint8Array, Uint8Array, Uint8Array, Uint8Array, Uint8Array];
  const [format, type] = [Constants.TEXTUREFORMAT_RGBA, Constants.TEXTURETYPE_UNSIGNED_BYTE];
  const studio = new RawCubeTexture(
    game,
    [right, left, up, down, front, back],
    pixels,
    format,
    type,
    true,
    false,
    Constants.TEXTURE_TRILINEAR_SAMPLINGMODE,
  );
  studio.gammaSpace = true;
  studio.level = level;
  studio.sphericalPolynomial = CubeMapToSphericalPolynomialTools.ConvertCubeMapToSphericalPolynomial({
    size: pixels,
    right,
    left,
    up,
    down,
    front,
    back,
    format,
    type,
    gammaSpace: true,
  });
  return studio;
};

export const stampTexture = (game: GameScene, { text, ring }: Extract<Finish, { kind: "stamp" }>): DynamicTexture => {
  const { wide, tall, color } = STAMP;
  const texture = new DynamicTexture("stamp", { width: wide, height: tall }, game, true);
  const context = texture.getContext() as CanvasRenderingContext2D;
  const lines = text.split("\n");
  const size = Math.min(tall * (ring ? 0.5 : 0.8 / lines.length), 190);
  context.clearRect(0, 0, wide, tall);
  context.fillStyle = color;
  context.strokeStyle = color;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `900 ${size}px "Arial Black", Arial, sans-serif`;
  lines.forEach((line, index) =>
    context.fillText(line, wide / 2, tall / 2 + (index - (lines.length - 1) / 2) * size, wide * 0.86),
  );
  if (ring) {
    context.lineWidth = tall * 0.065;
    context.beginPath();
    context.ellipse(wide / 2, tall / 2, wide * 0.44, tall * 0.42, 0, 0, Math.PI * 2);
    context.stroke();
  }
  context.globalCompositeOperation = "destination-out";
  Array.from({ length: 900 }, (_, index) => {
    const [x, y] = [(index * 0.754877) % 1, (index * 0.56984) % 1];
    context.globalAlpha = 0.25 + 0.6 * ((index * 0.381966) % 1);
    context.fillRect(x * wide, y * tall, 3 + ((index * 7) % 13), 1 + (index % 2));
  });
  texture.update();
  texture.hasAlpha = true;
  return texture;
};

export const createFinishes = (game: GameScene): Finishes => {
  const known = new Map<string, Material>();
  let studio: RawCubeTexture | undefined;

  const mapOf = (name: string, look: FinishLook, map: keyof typeof MAPS): ProceduralTexture => {
    const { pixels, metres, metallic, relief, pattern } = look;
    const fixed = (own: number) => own.toFixed(6);
    const fragmentSource = [
      NOISE,
      pattern,
      MAPS[map]
        .replaceAll("PIXELS", fixed(pixels))
        .replaceAll("METRES", `vec2(${metres.map(fixed).join(", ")})`)
        .replaceAll("RELIEF", fixed(relief))
        .replaceAll("METALLIC", fixed(metallic)),
    ].join("\n");
    const texture = new ProceduralTexture(`${name}-${map}`, pixels, { fragmentSource }, game, null, true);
    texture.refreshRate = 0;
    texture.gammaSpace = map === "color";
    texture.wrapU = Constants.TEXTURE_WRAP_ADDRESSMODE;
    texture.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE;
    texture.anisotropicFilteringLevel = 8;
    return texture;
  };

  const surface = (name: keyof typeof FINISHES): Material => {
    const material = new PBRMaterial(name, game);
    const look: FinishLook = FINISHES[name];
    studio ??= createStudio(game);
    material.reflectionTexture = studio;
    material.albedoTexture = mapOf(name, look, "color");
    material.bumpTexture = mapOf(name, look, "relief");
    material.metallicTexture = mapOf(name, look, "surface");
    material.metallic = 1;
    material.roughness = 1;
    material.useAmbientOcclusionFromMetallicTextureRed = true;
    material.useRoughnessFromMetallicTextureAlpha = false;
    material.useRoughnessFromMetallicTextureGreen = true;
    material.useMetallnessFromMetallicTextureBlue = true;
    return material;
  };

  const shade = (): Material => {
    const { pixels, soft, dark } = SHADE;
    const material = new StandardMaterial("shade", game);
    const rows = Array.from({ length: pixels * pixels }, (_, index) => {
      const [x, y] = [index % pixels, Math.floor(index / pixels)].map((own) =>
        Math.max(0, Math.abs(((own + 0.5) / pixels) * 2 - 1) - (1 - soft)) / soft,
      );
      const far = Math.min(1, Math.hypot(x ?? 0, y ?? 0));
      return [0, 0, 0, Math.round(255 * dark * (1 - far * far * (3 - 2 * far)))];
    });
    const texture = createTexture(game, pixels, pixels, Uint8Array.from(rows.flat()));
    texture.hasAlpha = true;
    texture.wrapU = Constants.TEXTURE_CLAMP_ADDRESSMODE;
    texture.wrapV = Constants.TEXTURE_CLAMP_ADDRESSMODE;
    material.disableLighting = true;
    material.diffuseTexture = texture;
    material.useAlphaFromDiffuseTexture = true;
    material.zOffset = -1;
    return material;
  };

  const glow = (): Material => {
    const material = new StandardMaterial("glow", game);
    material.disableLighting = true;
    material.emissiveColor = Color3.White();
    return material;
  };

  const stamp = (finish: Extract<Finish, { kind: "stamp" }>): Material => {
    const texture = stampTexture(game, finish);
    const material = new PBRMaterial("stamp", game);
    studio ??= createStudio(game);
    material.reflectionTexture = studio;
    material.albedoTexture = texture;
    material.useAlphaFromAlbedoTexture = true;
    material.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND;
    material.metallic = 0;
    material.roughness = 0.9;
    material.zOffset = -1;
    material.specularIntensity = 0.3;
    material.albedoColor = Color3.White();
    return material;
  };

  const create = (finish: Finish): Material => {
    if (finish.kind === "stamp") return stamp(finish);
    if (finish.name === "shade") return shade();
    return finish.name === "glow" ? glow() : surface(finish.name);
  };

  return (finish) => {
    const key = JSON.stringify(finish);
    const material = known.get(key) ?? create(finish);
    known.set(key, material);
    return material;
  };
};
