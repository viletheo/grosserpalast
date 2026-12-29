import { Constants } from "@babylonjs/core/Engines/constants.js";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial.js";
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture.js";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color.js";
import { Matrix, Vector3, Vector4 } from "@babylonjs/core/Maths/math.vector.js";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData.js";
import { DefaultRenderingPipeline } from "@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline.js";
import "@babylonjs/core/PostProcesses/RenderPipeline/postProcessRenderPipelineManagerSceneComponent.js";
import type { Scene as GameScene } from "@babylonjs/core/scene.js";
import type { Vector } from "../../space/types/vector.js";
import { HEAVENS } from "../constants/heavens.js";
import { HALO_FRAGMENT, HALO_VERTEX, PANE_FRAGMENT, PANE_VERTEX } from "../constants/skin-shader.js";
import { SKY_VERTEX } from "../constants/skies.js";
import { paneCorners } from "../rules/panes.js";
import type { Air, Hour } from "../types/air.js";
import type { SentPane } from "../types/block.js";
import type { Clump } from "../types/plant.js";
import type { FloraKeeper } from "./flora.js";
import type { SkinMaterials } from "./skins.js";

export type Breath = {
  readonly casters: readonly Mesh[];
  readonly panes: readonly SentPane[];
  readonly auras: readonly (readonly number[])[];
  readonly frontier: readonly Vector[];
};

export type AirKeeper = {
  readonly breathe: (air: Air | undefined, breath: Breath) => void;
  readonly look: (eyes: Vector) => void;
  readonly dispose: () => void;
};

export const SHADOW = { pixels: 2048, open: 44, closed: 17, deep: 130, stride: 2.5, auras: 8 } as const;

export const HALO = { size: 2.2, strength: 0.86 } as const;

export const VEIL = { from: 0.64, closed: 1, open: 0.8, nearest: 24, nearestOpen: 42, farthest: 100, beyond: 6, thin: 0.68 } as const;

export const shownAs = (own: number): number =>
  Math.min(1, (own * (2.51 * own + 0.03)) / (own * (2.43 * own + 0.59) + 0.14)) ** (1 / 2.2);

const farFrom = ([x, y, z]: Vector, [ax = 0, ay = 0, az = 0]: readonly number[]): number =>
  Math.hypot(x - ax, y - ay, z - az);

const isLit = (view: Matrix, half: number, { center, radius }: Clump): boolean => {
  const { x, y } = Vector3.TransformCoordinates(new Vector3(...center), view);
  return Math.abs(x) < 1 + radius / half && Math.abs(y) < 1 + radius / half;
};

export const createAir = (game: GameScene, skins: SkinMaterials, flora: FloraKeeper): AirKeeper => {
  let air: Air | undefined;
  let eyes: Vector = [0, 0, 0];
  let time = 0;
  let drawnAt: Vector | undefined;
  let breath: Breath = { casters: [], panes: [], auras: [], frontier: [] };
  let sunView = Matrix.Identity();
  let auraAt: number[] = [];
  let auraTint: number[] = [];
  let sight = 60;
  let paned = 0;
  let pipeline: DefaultRenderingPipeline | undefined;
  const domes = new Map<Hour, Mesh>();

  const targetOf = (name: string, format: number, clear: Color4): RenderTargetTexture => {
    const target = new RenderTargetTexture(
      name,
      SHADOW.pixels,
      game,
      false,
      true,
      Constants.TEXTURETYPE_FLOAT,
      false,
      Constants.TEXTURE_NEAREST_SAMPLINGMODE,
      true,
      false,
      false,
      format,
    );
    target.clearColor = clear;
    target.refreshRate = RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    target.renderList = [];
    target.ignoreCameraViewport = true;
    target.wrapU = Constants.TEXTURE_CLAMP_ADDRESSMODE;
    target.wrapV = Constants.TEXTURE_CLAMP_ADDRESSMODE;
    return target;
  };
  const shut = new Color4(2, -1, 0, 1);
  const wide = new Color4(-1, 2, 0, 1);
  const panes = targetOf("sun-panes", Constants.TEXTUREFORMAT_RGBA, shut);
  const depth = targetOf("sun-depth", Constants.TEXTUREFORMAT_R, new Color4(1, 1, 1, 1));

  const paneMaterial = new ShaderMaterial(
    "sun-pane",
    game,
    { vertexSource: PANE_VERTEX, fragmentSource: PANE_FRAGMENT },
    { attributes: ["position", "uv"], uniforms: ["sunView"] },
  );
  paneMaterial.backFaceCulling = false;
  paneMaterial.disableDepthWrite = true;
  paneMaterial.depthFunction = Constants.ALWAYS;
  const paneMesh = new Mesh("sun-panes", game);
  paneMesh.material = paneMaterial;
  paneMesh.isVisible = true;
  paneMesh.layerMask = 0;
  paneMesh.alwaysSelectAsActiveMesh = true;
  paneMesh.isPickable = false;

  const haloMaterial = new ShaderMaterial(
    "halo",
    game,
    { vertexSource: HALO_VERTEX, fragmentSource: HALO_FRAGMENT },
    { attributes: ["position", "uv", "color"], uniforms: ["viewProjection", "eye"], needAlphaBlending: true },
  );
  haloMaterial.backFaceCulling = false;
  haloMaterial.disableDepthWrite = true;
  haloMaterial.alphaMode = Constants.ALPHA_ADD;
  const haloMesh = new Mesh("halos", game);
  haloMesh.material = haloMaterial;
  haloMesh.alwaysSelectAsActiveMesh = true;
  haloMesh.isPickable = false;
  haloMesh.setEnabled(false);

  const drawHalos = () => {
    const isShown = air !== undefined && !air.isRich && breath.auras.length > 0;
    haloMesh.setEnabled(isShown);
    if (!isShown) return;
    const data = new VertexData();
    const strength = HALO.strength * (air?.aura ?? 1);
    data.positions = breath.auras.flatMap(([x = 0, y = 0, z = 0]) => [x, y, z, x, y, z, x, y, z, x, y, z]);
    data.uvs = breath.auras.flatMap(() => [-1, -1, 1, -1, 1, 1, -1, 1]);
    data.colors = breath.auras.flatMap(([, , , r = 0, g = 0, b = 0, power = 0]) => {
      const own = [r * strength, g * strength, b * strength, HALO.size * (0.7 + Math.min(1.2, power * 14))];
      return [...own, ...own, ...own, ...own];
    });
    data.indices = breath.auras.flatMap((_, index) => [0, 1, 2, 0, 2, 3].map((own) => index * 4 + own));
    data.applyToMesh(haloMesh, true);
    haloMesh.hasVertexAlpha = true;
  };

  const domeOf = (hour: Exclude<Hour, "none">): Mesh => {
    const found = domes.get(hour);
    if (found) return found;
    const dome = CreateSphere("heaven", { diameter: 1700, segments: 16, sideOrientation: Mesh.BACKSIDE }, game);
    dome.material = new ShaderMaterial(
      `heaven-${hour}`,
      game,
      { vertexSource: SKY_VERTEX, fragmentSource: HEAVENS[hour] },
      { attributes: ["position"], uniforms: ["world", "viewProjection", "cameraPosition", "sunWay", "time", "rimShown"] },
    );
    dome.isPickable = false;
    dome.alwaysSelectAsActiveMesh = true;
    dome.metadata = { isSky: true };
    domes.set(hour, dome);
    return dome;
  };

  const sunWay = () => {
    const [x, y, z] = air?.toward ?? [0, -1, 0];
    return new Vector3(-x, -y, -z).normalize();
  };
  const isSunny = () => (air ? air.sun[0] + air.sun[1] + air.sun[2] > 0 : false);
  const reach = () => (air?.isOpen ? SHADOW.open : SHADOW.closed);

  const changeNow = (): ((material: ShaderMaterial) => void) => {
    const open = air?.isOpen ? 1 : 0;
    const most = air?.isOpen ? VEIL.open : VEIL.closed;
    const eye = new Vector3(...eyes);
    const haze = new Color3(...(air?.haze ?? [0, 0, 0]));
    const airs = new Vector4((air?.density ?? 0) * VEIL.thin, open, open, isSunny() ? 1 : 0);
    const beam = air?.isOpen || paned > 0 ? (air?.beam ?? 0) : 0;
    const moods = new Vector4(air?.dapple ?? 0, beam, air?.aura ?? 0, reach() * 2);
    const veil = new Vector3(sight * VEIL.from, sight, breath.frontier.length > 0 ? most : 0);
    const sun = new Color3(...(air?.sun ?? [0, 0, 0]));
    const way = sunWay();
    const sky = air?.hour === "evening" ? new Color3(0.1, 0.15, 0.28) : new Color3(0.36, 0.5, 0.68);
    const [view, spots, tints, now, exposure] = [sunView, auraAt, auraTint, time, air?.exposure ?? 1];
    return (material) => {
      material.setFloat("time", now);
      material.setVector3("eye", eye);
      material.setColor3("hazeColor", haze);
      material.setVector4("airs", airs);
      material.setVector4("moods", moods);
      material.setVector3("veil", veil);
      material.setArray4("auraAt", spots);
      material.setArray3("auraTint", tints);
      material.setColor3("sunColor", sun);
      material.setVector3("sunWay", way);
      material.setMatrix("sunView", view);
      material.setTexture("sunDepth", depth);
      material.setTexture("sunPanes", panes);
      material.setColor3("skyColor", sky);
      material.setFloat("exposure", exposure);
    };
  };

  const chooseAuras = () => {
    const near = [...breath.auras].sort((first, second) => farFrom(eyes, first) - farFrom(eyes, second));
    const own = Array.from({ length: SHADOW.auras }, (_, index) => near[index] ?? [0, 0, 0, 0, 0, 0, 0]);
    auraAt = own.flatMap(([x = 0, y = 0, z = 0, , , , power = 0], index) => {
      const last = near[SHADOW.auras];
      const edge = last ? farFrom(eyes, last) : 40;
      const fade = Math.max(0, Math.min(1, (edge - farFrom(eyes, near[index] ?? [])) / 2));
      return [x, y, z, power * (last ? fade : 1)];
    });
    auraTint = own.flatMap(([, , , r = 0, g = 0, b = 0]) => [r, g, b]);
  };

  const drawSun = () => {
    drawnAt = eyes;
    if (!air?.isRich || !isSunny()) return;
    const half = reach();
    const { deep, pixels } = SHADOW;
    const way = sunWay();
    const up = Math.abs(way.y) > 0.95 ? new Vector3(0, 0, 1) : Vector3.Up();
    const center = new Vector3(...eyes);
    const view = Matrix.LookAtLH(center.add(way.scale(deep / 2)), center, up);
    const texel = (half * 2) / pixels;
    const middle = Vector3.TransformCoordinates(Vector3.Zero(), view);
    const [dx, dy] = [middle.x - Math.round(middle.x / texel) * texel, middle.y - Math.round(middle.y / texel) * texel];
    const projection = Matrix.OrthoOffCenterLH(-half + dx, half + dx, -half + dy, half + dy, 0.1, deep, true);
    sunView = view.multiply(projection);
    const shown = air.isOpen
      ? []
      : breath.panes
          .filter((pane) => farFrom(eyes, pane) < 26)
          .sort((first, second) => farFrom(eyes, second) - farFrom(eyes, first))
          .slice(-60);
    paned = shown.length;
    const { positions, indices, uvs } = paneCorners(shown);
    const data = new VertexData();
    data.positions = positions.length > 0 ? positions : [0, 0, 0];
    data.indices = indices.length > 0 ? indices : [0, 0, 0];
    data.uvs = uvs.length > 0 ? uvs : [0, 0];
    data.applyToMesh(paneMesh, true);
    paneMesh.alwaysSelectAsActiveMesh = true;
    paneMaterial.setMatrix("sunView", sunView);
    panes.clearColor = air.isOpen ? wide : shut;
    panes.renderList = shown.length > 0 ? [paneMesh] : [];
    panes.resetRefreshCounter();
    const casters = [...breath.casters, ...flora.cast((clump) => isLit(sunView, half, clump))];
    depth.renderList = casters;
    casters.forEach((mesh) => {
      const name = mesh.metadata?.skin;
      if (name) depth.setMaterialForRendering(mesh, skins.depthOf(name, mesh.metadata?.crowd === true));
    });
    skins.each(changeNow());
    depth.resetRefreshCounter();
  };

  const bloom = () => {
    const camera = game.activeCamera;
    if (!air?.isRich || !camera) {
      pipeline?.dispose();
      pipeline = undefined;
      return;
    }
    if (pipeline) return;
    pipeline = new DefaultRenderingPipeline("aura", false, game, [camera]);
    pipeline.imageProcessingEnabled = false;
    pipeline.samples = 2;
    pipeline.bloomEnabled = true;
    pipeline.bloomThreshold = 0.7;
    pipeline.bloomWeight = 0.36;
    pipeline.bloomKernel = 64;
    pipeline.bloomScale = 0.33;
  };

  const watch = game.onBeforeRenderObservable.add(() => {
    bloom();
    if (!air) return;
    time += Math.min(0.1, game.getEngine().getDeltaTime() / 1000);
    const nearest = Math.min(VEIL.farthest, ...breath.frontier.map((place) => farFrom(eyes, place)));
    const wanted = Math.max(air.isOpen ? VEIL.nearestOpen : VEIL.nearest, nearest * 1.1 + VEIL.beyond);
    sight += (wanted - sight) * (1 - Math.exp(-game.getEngine().getDeltaTime() / 700));
    if (air.isRich) chooseAuras();
    haloMaterial.setVector3("eye", new Vector3(...eyes));
    if (!drawnAt || farFrom(eyes, drawnAt) > SHADOW.stride) drawSun();
    skins.each(changeNow());
    if (air.isOpen && air.hour !== "none") {
      const { material } = domeOf(air.hour);
      if (material instanceof ShaderMaterial) {
        material.setVector3("sunWay", sunWay());
        material.setFloat("time", time);
        const [red, green, blue] = air.haze.map((own) => shownAs(own * (air?.exposure ?? 1)));
        material.setColor3("rimShown", new Color3(red, green, blue));
      }
    }
  });
  game.customRenderTargets.push(panes, depth);

  return {
    breathe(next, own) {
      air = next;
      breath = own;
      skins.enrich(next?.isRich === true);
      drawHalos();
      if (!next?.isRich) {
        panes.renderList = [];
        depth.renderList = [];
      }
      if (next) game.clearColor = new Color4(...next.haze, 1);
      drawnAt = undefined;
      domes.forEach((dome, hour) => dome.setEnabled(next?.isOpen === true && next.hour === hour));
      if (next?.isOpen && next.hour !== "none") domeOf(next.hour).setEnabled(true);
    },
    look(next) {
      eyes = next;
      domes.forEach((dome) => dome.position.set(...next));
    },
    dispose() {
      game.onBeforeRenderObservable.remove(watch);
      pipeline?.dispose();
      paneMesh.dispose(false, true);
      haloMesh.dispose(false, true);
      panes.dispose();
      depth.dispose();
      domes.forEach((dome) => dome.dispose(false, true));
    },
  };
};
