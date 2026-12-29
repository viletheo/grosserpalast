import "@babylonjs/core/Shaders/ShadersInclude/instancesDeclaration.js";
import "@babylonjs/core/Shaders/ShadersInclude/instancesVertex.js";
import { Constants } from "@babylonjs/core/Engines/constants.js";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js";
import { ProceduralTexture } from "@babylonjs/core/Materials/Textures/Procedurals/proceduralTexture.js";
import { Vector2, Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import type { Scene as GameScene } from "@babylonjs/core/scene.js";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh.js";
import type { BaseTexture } from "@babylonjs/core/Materials/Textures/baseTexture.js";
import { RawTexture } from "@babylonjs/core/Materials/Textures/rawTexture.js";
import { FINISHES, NOISE } from "../constants/finishes.js";
import { SPOT } from "../constants/spot-light.js";
import { SKIN_TOOLS, SKINS } from "../constants/skins.js";
import {
  DEPTH_FRAGMENT,
  DEPTH_VERTEX,
  FIRST_FRAGMENT,
  FIRST_VERTEX,
  SKIN_FRAGMENT,
  SKIN_MAPS,
  SKIN_VERTEX,
} from "../constants/skin-shader.js";
import type { Finish } from "../types/form.js";
import type { SkinLook } from "../types/skin.js";
import type { PaneTable, ShownLight } from "../types/spot-light.js";
import type { SkinName } from "../types/surface.js";
import { stampTexture } from "./finishes.js";

export type SkinMaterials = {
  readonly of: (name: SkinName, blends: boolean, crowd?: boolean) => ShaderMaterial;
  readonly thing: (finish: Finish) => ShaderMaterial | undefined;
  readonly depthOf: (name: SkinName, crowd?: boolean) => ShaderMaterial;
  readonly each: (change: (material: ShaderMaterial) => void) => void;
  readonly first: () => ShaderMaterial;
  readonly enrich: (isRich: boolean) => void;
};

export const createSkins = (game: GameScene): SkinMaterials => {
  const materials = new Map<string, ShaderMaterial>();
  const depths = new Map<string, ShaderMaterial>();
  const textures = new Map<string, ProceduralTexture>();
  const changes: ((material: ShaderMaterial) => void)[] = [];
  let isRich = false;
  let early: ShaderMaterial | undefined;

  const drawnTexture = (key: string, { pixels, metres, relief, pattern, mode }: SkinLook, map: keyof typeof SKIN_MAPS): ProceduralTexture => {
    const found = textures.get(key);
    if (found) return found;
    const fixed = (own: number) => own.toFixed(6);
    const fragmentSource = [
      NOISE,
      SKIN_TOOLS,
      pattern,
      SKIN_MAPS[map]
        .replaceAll("PIXELS", fixed(pixels))
        .replaceAll("METRES", `vec2(${metres.map(fixed).join(", ")})`)
        .replaceAll("RELIEF", fixed(relief))
        .replaceAll("CUT", mode === "cut" ? "skin.open" : "clamp(skin.height, 0.0, 1.0)"),
    ].join("\n");
    const texture = new ProceduralTexture(key, pixels, { fragmentSource }, game, null, true);
    texture.refreshRate = 0;
    texture.wrapU = Constants.TEXTURE_WRAP_ADDRESSMODE;
    texture.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE;
    texture.anisotropicFilteringLevel = 4;
    textures.set(key, texture);
    return texture;
  };

  const textureOf = (name: SkinName, map: keyof typeof SKIN_MAPS): ProceduralTexture =>
    drawnTexture(`${name}-${map}`, SKINS[name], map);

  const lightMesh = (material: ShaderMaterial, { metadata }: AbstractMesh) => {
    const effect = material.getEffect();
    if (!effect) return;
    const { lit, panes }: { readonly lit?: ShownLight; readonly panes?: PaneTable } = metadata ?? {};
    const table = lit?.panes ?? panes;
    effect.setFloat("paneCount", table?.count ?? 0);
    if (table && table.count > 0) {
      effect.setArray4("paneAt", [...table.at]);
      effect.setArray4("paneSide", [...table.side]);
    }
    if (!lit) return;
    effect.setArray3("spotLight", lit.light);
    effect.setArray3("spotWay", lit.way);
    effect.setFloat("spotShare", lit.share);
  };

  let even: RawTexture | undefined;
  const evenTexture = (): RawTexture => {
    even ??= RawTexture.CreateRGBATexture(Uint8Array.from([128, 128, 230, 255]), 1, 1, game, false, false);
    return even;
  };

  const definesOf = (mode: SkinLook["mode"], blends: boolean) => [
    ...(mode === "cut" ? ["#define CUT"] : []),
    ...(mode === "veil" ? ["#define VEIL"] : []),
    ...(mode === "leaf" ? ["#define LEAF"] : []),
    ...(mode === "water" ? ["#define WATER"] : []),
    ...(mode === "glass" ? ["#define GLASS"] : []),
    ...(mode === "glow" ? ["#define GLOW"] : []),
    ...(mode === "gloom" ? ["#define GLOOM"] : []),
    ...(mode === "beam" ? ["#define BEAM"] : []),
    ...(mode === "glare" ? ["#define GLARE"] : []),
    ...(mode === "stamp" ? ["#define STAMP"] : []),
    ...(blends && mode === "solid" ? ["#define BLENDS"] : []),
  ];

  type Making = {
    readonly mode: SkinLook["mode"];
    readonly metres: SkinLook["metres"];
    readonly metallic: number;
    readonly blends: boolean;
    readonly use: "place" | "crowd" | "thing";
    readonly maps: () => readonly [color: BaseTexture, surface: BaseTexture];
  };

  const materialOf = (key: string, { mode, metres, metallic, blends, use, maps }: Making): ShaderMaterial => {
    const found = materials.get(key);
    if (found) return found;
    const isClear = mode === "stamp" || mode === "glass" || mode === "water" || mode === "gloom" || mode === "beam" || mode === "glare" || blends;
    const material = new ShaderMaterial(
      `skin-${key}`,
      game,
      {
        vertexSource: SKIN_VERTEX,
        fragmentSource: SKIN_FRAGMENT.replaceAll("PANES", String(SPOT.panes)).replaceAll("EXPOSURE", "exposure").replace(
          "uniform vec3 skyColor;",
          "uniform vec3 skyColor;\nuniform float exposure;",
        ),
      },
      {
        attributes: [
          "position",
          "normal",
          "uv",
          "color",
          ...(use === "thing" ? [] : ["light", "way"]),
          ...(use === "crowd" ? ["instanceTint", "instanceLight"] : []),
        ],
        uniforms: [
          "world",
          "viewProjection",
          "time",
          "metres",
          "metallic",
          "eye",
          "hazeColor",
          "airs",
          "sunColor",
          "sunWay",
          "sunView",
          "skyColor",
          "exposure",
          "moods",
          "veil",
          "auraAt",
          "auraTint",
          "paneAt",
          "paneSide",
          "paneCount",
          ...(use === "thing" ? ["spotLight", "spotWay", "spotShare"] : []),
        ],
        samplers: ["skinA", "skinB", "sunDepth", "sunPanes"],
        defines: [
          ...definesOf(mode, blends),
          ...(use === "thing" ? ["#define THING"] : []),
          ...(isRich ? ["#define RICH"] : []),
        ],
        needAlphaBlending: isClear,
      },
    );
    const [color, surface] = maps();
    material.setTexture("skinA", color);
    material.setTexture("skinB", surface);
    material.setVector2("metres", new Vector2(...metres));
    material.setFloat("metallic", metallic);
    material.setVector3("eye", Vector3.Zero());
    material.backFaceCulling = mode === "solid" || mode === "glow" || mode === "veil" || mode === "stamp";
    if (blends || mode === "gloom" || mode === "stamp") material.zOffset = -1;
    material.onBindObservable.add((mesh) => lightMesh(material, mesh));
    if (isClear) material.disableDepthWrite = true;
    if (mode === "beam" || mode === "glare") material.alphaMode = Constants.ALPHA_ADD;
    changes.forEach((change) => change(material));
    material.freeze();
    materials.set(key, material);
    return material;
  };

  return {
    of(name, blends, crowd = false) {
      const { metres, metallic, mode }: SkinLook = SKINS[name];
      return materialOf(`${name}-${blends}-${crowd}`, {
        mode,
        metres,
        metallic,
        blends,
        use: crowd ? "crowd" : "place",
        maps: () => [textureOf(name, "color"), textureOf(name, "surface")],
      });
    },
    thing(finish) {
      const making = { metres: [1, 1], blends: false, use: "thing" } as const;
      if (finish.kind === "stamp") {
        return materialOf(`thing-${JSON.stringify(finish)}`, {
          ...making,
          mode: "stamp",
          metallic: 0,
          maps: () => [stampTexture(game, finish), evenTexture()],
        });
      }
      const { name } = finish;
      if (name === "shade" || name === "glow") return undefined;
      const look: SkinLook = { ...FINISHES[name], mode: "solid" };
      return materialOf(`thing-${name}`, {
        ...making,
        mode: "solid",
        metallic: look.metallic,
        maps: () => [drawnTexture(`thing-${name}-color`, look, "color"), drawnTexture(`thing-${name}-surface`, look, "surface")],
      });
    },
    depthOf(name, crowd = false) {
      const { metres, mode }: SkinLook = SKINS[name];
      const key = `${mode === "cut" ? name : mode === "leaf" ? "leaf" : "solid"}-${crowd}`;
      const found = depths.get(key);
      if (found) return found;
      const material = new ShaderMaterial(
        `depth-${key}`,
        game,
        { vertexSource: DEPTH_VERTEX, fragmentSource: DEPTH_FRAGMENT },
        {
          attributes: mode === "cut" ? ["position", "uv"] : ["position"],
          uniforms: ["world", "sunView", ...(mode === "cut" ? ["metres"] : [])],
          samplers: [...(mode === "cut" ? ["skinA"] : []), "sunPanes"],
          defines: mode === "cut" ? ["#define CUT"] : mode === "leaf" ? ["#define LEAF"] : [],
        },
      );
      if (mode === "cut") {
        material.setTexture("skinA", textureOf(name, "color"));
        material.setVector2("metres", new Vector2(...metres));
      }
      material.backFaceCulling = false;
      changes.forEach((change) => change(material));
      material.freeze();
      depths.set(key, material);
      return material;
    },
    first() {
      if (early) return early;
      early = new ShaderMaterial(
        "first",
        game,
        { vertexSource: FIRST_VERTEX, fragmentSource: FIRST_FRAGMENT },
        { attributes: ["position"], uniforms: ["world", "viewProjection"] },
      );
      early.disableColorWrite = true;
      early.freeze();
      return early;
    },
    enrich(next) {
      if (next === isRich) return;
      isRich = next;
      materials.forEach((material) => {
        const own = material.options.defines.filter((define) => define !== "#define RICH");
        material.options.defines = next ? [...own, "#define RICH"] : own;
        material.markDirty(true);
      });
    },
    each(change) {
      changes.push(change);
      if (changes.length > 1) changes.splice(0, changes.length - 1);
      [...materials.values(), ...depths.values()].forEach(change);
    },
  };
};
