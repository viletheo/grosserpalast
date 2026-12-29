import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent.js";
import { Constants } from "@babylonjs/core/Engines/constants.js";
import type { Light } from "@babylonjs/core/Lights/light.js";
import { PointLight } from "@babylonjs/core/Lights/pointLight.js";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator.js";
import { SpotLight } from "@babylonjs/core/Lights/spotLight.js";
import type { Material } from "@babylonjs/core/Materials/material.js";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { ProceduralTexture } from "@babylonjs/core/Materials/Textures/Procedurals/proceduralTexture.js";
import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import type { Scene as GameScene } from "@babylonjs/core/scene.js";
import { add, scaled } from "../../space/rules/vector.js";
import type { Vector } from "../../space/types/vector.js";
import { DAYLIGHT, HAZE, HAZE_VERTEX, OPENINGS } from "../constants/daylight.js";
import { beamOf } from "../rules/daylight.js";
import type { Beam, BuiltDaylight, Daylight, RoomSun } from "../types/daylight.js";
import type { MeshData } from "../types/mesh.js";
import type { PaintedPart } from "./materials.js";
import { createMesh } from "./materials.js";

export const createDaylight = (
  game: GameScene,
  materials: Readonly<Record<PaintedPart, Material>>,
): Daylight => {
  const rooms = new Map<string, { readonly turn: (isOn: boolean) => void; readonly end: () => void }>();
  const sunny = new Map<PaintedPart, StandardMaterial>();
  const own = new Set<Light>();
  const before = new Map<Light, { readonly intensity: number; readonly isOn: boolean }>();
  let isOn = false;

  const fixed = (value: number) => value.toFixed(6);
  const vec = (values: readonly number[]) => `vec${values.length}(${values.map(fixed).join(", ")})`;
  const written = (source: string, names: Readonly<Record<string, string>>) =>
    Object.entries(names).reduce(
      (text, [name, value]) => text.replace(new RegExp(`\\b${name}\\b`, "g"), value),
      source,
    );
  const namesOf = ({ forward, right, up, center, half }: Beam) => ({
    FORWARD: vec(forward),
    RIGHT: vec(right),
    UP: vec(up),
    CENTER: vec(center),
    HALF: fixed(half),
  });

  const sunnyFor = (part: PaintedPart): StandardMaterial => {
    const known = sunny.get(part);
    if (known) return known;
    const material = new StandardMaterial(`sunny-${part}`, game);
    const plain = materials[part];
    if (plain instanceof StandardMaterial && plain.diffuseTexture) {
      material.diffuseTexture = plain.diffuseTexture;
    }
    material.specularColor = new Color3(0.2, 0.2, 0.2);
    material.specularPower = 48;
    material.alphaMode = Constants.ALPHA_ADD;
    material.transparencyMode = StandardMaterial.MATERIAL_ALPHABLEND;
    material.zOffset = -1;
    sunny.set(part, material);
    return material;
  };

  const openingsOf = ({ openings, leaves }: RoomSun, beam: Beam): ProceduralTexture => {
    const lines = openings.map(({ frame: { origin, right, out }, size, panes }) => {
      const args = [origin, right, out, size, panes].map(vec).join(", ");
      return `open = max(open, opening(point, ${args}));`;
    });
    const main = written(OPENINGS, { ...namesOf(beam), LEAVES: fixed(leaves) }).replace(
      "\n  OPENINGS\n",
      `\n  ${lines.join("\n  ")}\n`,
    );
    const texture = new ProceduralTexture(
      "openings",
      DAYLIGHT.pixels,
      { fragmentSource: main },
      game,
      null,
      true,
    );
    texture.wrapU = Constants.TEXTURE_CLAMP_ADDRESSMODE;
    texture.wrapV = Constants.TEXTURE_CLAMP_ADDRESSMODE;
    texture.refreshRate = leaves > 0 ? 2 : 0;
    texture.setFloat("time", 0);
    return texture;
  };

  const hazeOf = (sun: RoomSun, beam: Beam, openings: ProceduralTexture): Mesh => {
    const { low, high, tint, haze } = sun;
    const [wide, tall, deep] = add(high, low, -1);
    const mesh = CreateBox(
      "haze",
      { width: wide, height: tall, depth: deep, sideOrientation: Mesh.BACKSIDE },
      game,
    );
    mesh.position.set(...scaled(add(low, high), 0.5));
    const fragmentSource = written(HAZE, {
      ...namesOf(beam),
      LOW: vec(low),
      HIGH: vec(high),
      TINT: vec(tint),
      DENSITY: fixed(haze),
      STEPS: `${DAYLIGHT.steps}`,
    });
    const material = new ShaderMaterial(
      "haze",
      game,
      { vertexSource: HAZE_VERTEX, fragmentSource },
      {
        attributes: ["position"],
        uniforms: ["world", "viewProjection", "cameraPosition", "time"],
        samplers: ["openings"],
        needAlphaBlending: true,
      },
    );
    material.setTexture("openings", openings);
    material.setFloat("time", 0);
    material.alphaMode = Constants.ALPHA_ADD;
    material.depthFunction = Constants.ALWAYS;
    material.disableDepthWrite = true;
    mesh.material = material;
    mesh.isPickable = false;
    mesh.alphaIndex = 1e6;
    return mesh;
  };

  const sunOf = ({ tint, power }: RoomSun, beam: Beam, openings: ProceduralTexture): SpotLight => {
    const { away, room } = DAYLIGHT;
    const from: Vector = add(beam.center, beam.forward, -away);
    const angle = 2 * Math.atan(beam.half / away);
    const light = new SpotLight(
      "daylight",
      new Vector3(...from),
      new Vector3(...beam.forward),
      angle,
      0,
      game,
    );
    light.falloffType = SpotLight.FALLOFF_STANDARD;
    light.diffuse = Color3.FromArray([...tint]);
    light.specular = light.diffuse;
    light.intensity = power;
    light.projectionTextureLightNear = away - room;
    light.projectionTextureLightFar = away + room;
    light.projectionTextureUpDirection = new Vector3(...beam.up);
    light.projectionTexture = openings;
    light.shadowMinZ = away - 4;
    light.shadowMaxZ = away + room / 2;
    return light;
  };

  const only = (meshes: readonly Mesh[], light: Light) => {
    game.lights.forEach((other) => {
      if (other !== light) other.excludedMeshes.push(...meshes);
    });
  };

  return {
    add(key, { sun, ambient, lamps, lit, casters }) {
      if (rooms.has(key)) return;
      const beam = beamOf(sun);
      const openings = openingsOf(sun, beam);
      const light = sunOf(sun, beam, openings);
      const points = lamps.slice(0, DAYLIGHT.lamps).map(({ position, tint, power }) => {
        const point = new PointLight("glow", new Vector3(...position), game);
        point.falloffType = PointLight.FALLOFF_STANDARD;
        point.diffuse = Color3.FromArray([...tint]);
        point.specular = point.diffuse;
        point.intensity = power * 1.6;
        point.range = 7;
        return point;
      });
      [light, ...points].forEach((each) => own.add(each));
      const drawn = lit.map((data: MeshData) => {
        const mesh = createMesh("sunny", data, materials, game);
        mesh.material = sunnyFor(data.part as PaintedPart);
        mesh.hasVertexAlpha = false;
        mesh.receiveShadows = true;
        return mesh;
      });
      only(drawn, light);
      const dark = casters.map((data) => {
        const mesh = createMesh("caster", data, materials, game);
        mesh.layerMask = 0;
        return mesh;
      });
      const shadows = new ShadowGenerator(DAYLIGHT.shadows, light);
      shadows.usePercentageCloserFiltering = true;
      shadows.bias = 0.0006;
      shadows.normalBias = 0.004;
      const map = shadows.getShadowMap();
      if (map) {
        map.renderList = [...dark];
        map.getCustomRenderList = () => [
          ...dark,
          ...game.meshes.filter(({ metadata }) => metadata?.casts === true),
        ];
      }
      const haze = sun.haze > 0 ? hazeOf(sun, beam, openings) : undefined;
      let time = 0;
      const watch = game.onBeforeRenderObservable.add(() => {
        if (!light.isEnabled()) return;
        time += Math.min(0.1, game.getEngine().getDeltaTime() / 1000);
        openings.setFloat("time", time);
        if (haze?.material instanceof ShaderMaterial) haze.material.setFloat("time", time);
      });
      const [red, green, blue] = ambient.map((value) => 1 - Math.exp(-value));
      const level = ((red ?? 0) + (green ?? 0) + (blue ?? 0)) / 3;
      const turn = (isShown: boolean) => {
        [light, ...points].forEach((each) => each.setEnabled(isShown));
        [...drawn, ...dark, ...(haze ? [haze] : [])].forEach((mesh) => mesh.setEnabled(isShown));
        if (isShown) {
          game.lights.forEach((each) => {
            if (own.has(each)) return;
            const rest = before.get(each) ?? {
              intensity: each.intensity,
              isOn: each.isEnabled(),
            };
            before.set(each, rest);
            if (each.getClassName() !== "HemisphericLight") each.setEnabled(false);
            else each.intensity = rest.intensity * level * DAYLIGHT.sky;
          });
          game.environmentIntensity = level * DAYLIGHT.air;
        }
      };
      turn(false);
      rooms.set(key, {
        turn,
        end() {
          game.onBeforeRenderObservable.remove(watch);
          shadows.dispose();
          [...drawn, ...dark].forEach((mesh) => mesh.dispose());
          haze?.dispose(false, true);
          [light, ...points].forEach((each) => {
            own.delete(each);
            each.dispose();
          });
          openings.dispose();
        },
      });
    },
    show(keys) {
      const shown = [...rooms].filter(([key]) => keys.has(key));
      if (isOn && shown.length === 0) {
        before.forEach((rest, light) => {
          light.intensity = rest.intensity;
          light.setEnabled(rest.isOn);
        });
        before.clear();
        game.environmentIntensity = 1;
      }
      isOn = shown.length > 0;
      rooms.forEach(({ turn }, key) => turn(shown[0]?.[0] === key));
    },
    remove(key) {
      rooms.get(key)?.end();
      rooms.delete(key);
    },
  };
};
