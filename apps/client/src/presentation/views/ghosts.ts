import "@babylonjs/core/Engines/Extensions/engine.dynamicTexture.js";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial.js";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture.js";
import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder.js";
import { CreateCapsule } from "@babylonjs/core/Meshes/Builders/capsuleBuilder.js";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder.js";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import type { Scene } from "@babylonjs/core/scene.js";
import { shifted } from "@rabbithxle/shared/scene/physical/rules/place";
import type { SentShift } from "@rabbithxle/shared/scene/physical/types/block";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";
import type { ShowMessage } from "../../application/types/chat.js";
import type { Player } from "../../domain/types/ghost.js";
import type { HidePlayer, ShowPlayer, View } from "../../application/types/ghost.js";
import { GHOST, LABEL } from "../constants/ghosts.js";
import { playerNameView } from "./player-id.js";

export const createGhosts = (
  game: Scene,
  mirror: (place: Vector) => SentShift | undefined,
): {
  show: ShowPlayer;
  hide: HidePlayer;
  say: ShowMessage;
  clear: () => void;
  update: (seconds: number) => void;
} => {
  const ghosts = new Map<
    string,
    {
      root: TransformNode;
      head: TransformNode;
      goal: View;
      texture: DynamicTexture;
      name: string | undefined;
    }
  >();
  const said = new Map<string, readonly string[]>();

  const paint = (name: string, color: Color3, alpha: number) => {
    const material = new StandardMaterial(name, game);
    material.disableLighting = true;
    material.emissiveColor = color;
    material.alpha = alpha;
    return material;
  };

  const write = (texture: DynamicTexture, player: Pick<Player, "id" | "name">) => {
    const pen = texture.getContext() as CanvasRenderingContext2D;
    const { width, line, messages, font, idFont, ink, paper } = LABEL;
    pen.clearRect(0, 0, width, line * (messages + 1));
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    const row = (text: string, style: string, place: number) => {
      pen.font = style;
      const fits = (value: string) => pen.measureText(value).width <= width - 40;
      let shown = text;
      while (!fits(shown)) shown = `${shown.slice(0, -2)}…`;
      const wide = pen.measureText(shown).width + 32;
      pen.fillStyle = paper;
      pen.fillRect((width - wide) / 2, place * line + 3, wide, line - 6);
      pen.fillStyle = ink;
      pen.fillText(shown, width / 2, (place + 0.5) * line + 2);
    };
    const texts = said.get(player.id) ?? [];
    texts.forEach((text, index) => row(text, font, messages - texts.length + index));
    row(playerNameView(player), idFont, messages);
    texture.update();
  };

  const create = ({ id, name, ...goal }: Player) => {
    const { radius, height, eyes, alpha } = GHOST;
    const hue = [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 360, 7);
    const color = Color3.FromHSV(hue, 0.45, 1);
    const root = new TransformNode(`ghost-${id}`, game);
    const head = new TransformNode("head", game);
    head.parent = root;
    const body = CreateCapsule("body", { radius, height, tessellation: 20 }, game);
    body.parent = root;
    body.position.y = height / 2 - eyes;
    body.material = paint("body", color, alpha);
    body.metadata = { casts: true };
    const visor = CreateBox("visor", { width: 0.34, height: 0.12, depth: 0.12 }, game);
    visor.parent = head;
    visor.position.z = radius - 0.03;
    visor.material = paint("visor", new Color3(0.06, 0.07, 0.1), 0.95);
    const gaze = CreateCylinder(
      "gaze",
      { height: 0.9, diameterTop: 0.5, diameterBottom: 0.06, tessellation: 16 },
      game,
    );
    gaze.parent = head;
    gaze.rotation.x = Math.PI / 2;
    gaze.position.z = radius + 0.5;
    gaze.material = paint("gaze", color, 0.16);
    const tall = LABEL.line * (LABEL.messages + 1);
    const texture = new DynamicTexture("label", { width: LABEL.width, height: tall }, game, true);
    texture.hasAlpha = true;
    const label = CreatePlane(
      "label",
      { width: LABEL.width * LABEL.scale, height: tall * LABEL.scale },
      game,
    );
    label.parent = root;
    label.position.y = LABEL.above + (tall * LABEL.scale) / 2;
    label.billboardMode = Mesh.BILLBOARDMODE_ALL;
    const tag = paint("label", Color3.White(), 1);
    tag.diffuseTexture = texture;
    tag.useAlphaFromDiffuseTexture = true;
    label.material = tag;
    write(texture, { id, name });
    root.position.set(...goal.position);
    root.rotation.y = goal.turn;
    head.rotation.x = goal.tilt;
    return { root, head, goal, texture, name };
  };

  const hide: HidePlayer = (id) => {
    ghosts.get(id)?.root.dispose(false, true);
    ghosts.delete(id);
  };

  return {
    show: (player) => {
      const { id, name, ...goal } = player;
      const ghost = ghosts.get(id);
      if (!ghost) return void ghosts.set(id, create(player));
      ghost.goal = goal;
      if (ghost.name === name) return;
      ghost.name = name;
      write(ghost.texture, player);
    },
    hide,
    say: ({ id, text }) => {
      said.set(id, [...(said.get(id) ?? []), text].slice(-LABEL.messages));
      const ghost = ghosts.get(id);
      if (ghost) write(ghost.texture, { id, name: ghost.name });
    },
    clear: () => {
      [...ghosts.keys()].forEach(hide);
      said.clear();
    },
    update: (seconds) => {
      const share = 1 - Math.exp(-GHOST.follow * seconds);
      const eyes = game.activeCamera?.position ?? Vector3.Zero();
      ghosts.forEach(({ root, head, goal }) => {
        const shift = mirror(goal.position);
        const place = new Vector3(...(shift ? shifted(shift, goal.position) : goal.position));
        const isFar = Vector3.Distance(root.position, place) > GHOST.farthest;
        Vector3.LerpToRef(root.position, place, isFar ? 1 : share, root.position);
        root.setEnabled(Vector3.Distance(root.position, eyes) > GHOST.nearest);
        const turn = goal.turn + (shift?.[3] ?? 0) - root.rotation.y;
        root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * share;
        head.rotation.x += (goal.tilt - head.rotation.x) * share;
      });
    },
  };
};
