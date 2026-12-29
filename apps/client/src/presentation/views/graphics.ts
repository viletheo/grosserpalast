import { Animation } from "@babylonjs/core/Animations/animation.js";
import type { IAnimationKey } from "@babylonjs/core/Animations/animationKey.js";
import { Color3 } from "@babylonjs/core/Maths/math.color.js";
import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { Mesh } from "@babylonjs/core/Meshes/mesh.js";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData.js";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import type { Scene } from "@babylonjs/core/scene.js";
import { FINISHES } from "@rabbithxle/shared/scene/physical/constants/finishes";
import { formsOf } from "@rabbithxle/shared/scene/physical/rules/forms";
import type { Finishes } from "@rabbithxle/shared/scene/physical/types/finish";
import { GRAPHIC } from "@rabbithxle/shared/scene/physical/constants/graphic";
import type { ThingNode } from "@rabbithxle/shared/scene/physical/types/thing";
import type { ThingLights } from "@rabbithxle/shared/scene/physical/types/spot-light";
import { SPOT } from "@rabbithxle/shared/scene/physical/constants/spot-light";
import { easeLight, NO_PANES } from "@rabbithxle/shared/scene/physical/rules/spot-light";
import { bentBy, between, stretchedBy } from "@rabbithxle/shared/scene/space/rules/bend";
import { bounceInOut } from "@rabbithxle/shared/scene/space/rules/ease";
import type { Bend, Bent } from "@rabbithxle/shared/scene/space/types/bend";
import type { Motion, Turning } from "@rabbithxle/shared/scene/space/types/motion";
import type { ChangeEntities, ShownScene, Touched } from "../../application/types/entities.js";
import type { Stage } from "../../application/types/remote.js";
import { JOINING } from "../constants/graphics.js";
import type { Batch, Clip, DrawnFamily, DrawnGraphic, DrawnNode, Joining } from "../types/graphic.js";

const emptyBatch = (): Omit<Batch, "finish"> => ({
  positions: [],
  normals: [],
  uvs: [],
  colors: [],
  indices: [],
});

const SENSE = 45;

type Piece = { readonly node: ThingNode; readonly place: Matrix; readonly shift: number };

type Before = Pick<Joining, "bends" | "turn"> & { readonly place: Vector3 };

type Built = Pick<Batch, "finish"> & { readonly data: VertexData };

type Folded = { readonly own: Bent | undefined; readonly bent: Bent | undefined };

export const createGraphics = (
  game: Scene,
  now: () => number,
  finishes: Finishes,
  scene: ShownScene,
  lights?: Pick<ThingLights, "isStaged" | "at">,
): Stage & { change: ChangeEntities; reveal: () => void; clear: () => void; update: () => void } => {
  const root = new TransformNode("graphics", game);
  root.setEnabled(false);
  const axes = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };
  const spare = new Quaternion();
  const middle = new Vector3();
  let isStaged = lights?.isStaged();
  const drawn = new Map<number, DrawnGraphic>();
  let lead = -Infinity;

  const clipOf = <Key extends { readonly at: number }>(
    keys: readonly Key[],
    type: number,
    read: (key: Key) => Pick<IAnimationKey, "value" | "inTangent" | "outTangent">,
  ): Clip => {
    const [since, until] = [keys[0]?.at ?? 0, keys.at(-1)?.at ?? 0];
    const animation = new Animation("clip", "value", 1, type);
    animation.setKeys(keys.map((key) => ({ frame: (key.at - since) / 1000, ...read(key) })));
    return { animation, since, until };
  };

  const placesOf = (motion: Motion) =>
    clipOf(motion, Animation.ANIMATIONTYPE_VECTOR3, ({ position, arrives, leaves }) => ({
      value: new Vector3(...position),
      inTangent: new Vector3(...arrives),
      outTangent: new Vector3(...leaves),
    }));

  const turnsOf = (motion: Motion) =>
    clipOf(motion, Animation.ANIMATIONTYPE_QUATERNION, ({ turn }) => ({
      value: new Quaternion(...turn),
    }));

  const anglesOf = ({ keys }: Turning) =>
    clipOf(keys, Animation.ANIMATIONTYPE_FLOAT, ({ angle, arrives, leaves }) => ({
      value: angle,
      inTangent: arrives,
      outTangent: leaves,
    }));

  const readAt = ({ animation, since, until }: Clip, moment: number) =>
    animation.evaluate((Math.min(until, Math.max(since, moment)) - since) / 1000);

  const stretchAt = (places: Clip, soft: number, moment: number): Bent | undefined => {
    if (soft === 0) return undefined;
    const [before, after] = [readAt(places, moment - SENSE), readAt(places, moment + SENSE)];
    const share = 1000 / (2 * SENSE);
    return stretchedBy(
      [(after.x - before.x) * share, (after.y - before.y) * share, (after.z - before.z) * share],
      soft,
    );
  };

  const matrixOf = (bent: Bent | undefined): Matrix => {
    if (!bent) return Matrix.Identity();
    const [[a, b, c], [d, e, f], [g, h, i]] = bent.rows;
    return Matrix.FromValues(a, b, c, 0, d, e, f, 0, g, h, i, 0, ...bent.offset, 1);
  };

  const bend = (pivot: TransformNode, { own, bent }: Folded) => {
    const { x, y, z } = pivot.position;
    const turned = Matrix.Compose(Vector3.One(), pivot.rotationQuaternion ?? new Quaternion(), Vector3.Zero());
    const place = matrixOf(bent).multiply(Matrix.Translation(x, y, z));
    pivot.freezeWorldMatrix(matrixOf(own).multiply(turned).multiply(place));
    pivot.getChildMeshes(false).forEach((mesh) => mesh.computeWorldMatrix(true));
  };

  const built = new Map<string, readonly Built[]>();

  const build = (pieces: readonly Piece[]): readonly Built[] => {
    const batches = new Map<string, Batch>();
    pieces.forEach(({ node, place, shift }) => {
      const color = Color3.FromHexString(node.color);
      const { r, g, b } = node.material === "glow" ? color : color.toLinearSpace();
      formsOf(node, shift).forEach(({ finish, triangles }) => {
        const key = JSON.stringify(finish);
        const batch = batches.get(key) ?? { finish, ...emptyBatch() };
        batches.set(key, batch);
        const look =
          finish.kind === "stamp" || finish.name === "shade" || finish.name === "glow"
            ? null
            : FINISHES[finish.name];
        const [wide, tall] = look?.metres ?? [1, 1];
        const [right, up] = [0.618034, 0.381966].map((step) => {
          const slip = (shift * step) % 1;
          if (!look) return 0;
          return look.repeats ? slip : 0.5 + (slip - 0.5) * 0.4;
        }) as [number, number];
        triangles.flat().forEach(({ point, normal, uv, wear }) => {
          const at = Vector3.TransformCoordinates(new Vector3(...point), place);
          const out = Vector3.TransformNormal(new Vector3(...normal), place);
          batch.positions.push(at.x, at.y, at.z);
          batch.normals.push(out.x, out.y, out.z);
          batch.uvs.push(uv[0] / wide + right, uv[1] / tall + up);
          batch.colors.push(r * wear, g * wear, b * wear, 1);
          batch.indices.push(batch.indices.length);
        });
      });
    });
    return [...batches.values()].map(({ finish, positions, normals, uvs, colors, indices }) => {
      const data = new VertexData();
      Object.assign(data, { positions, normals, uvs, colors, indices });
      return { finish, data };
    });
  };

  const builtOf = (pieces: readonly Piece[]): readonly Built[] => {
    const key = JSON.stringify(pieces.map(({ node, place, shift }) => [node, [...place.m], shift]));
    const made = built.get(key) ?? build(pieces);
    built.set(key, made);
    return made;
  };

  const middleOf = (pieces: readonly Piece[]): Vector3 => {
    const [low, high] = [new Vector3(Infinity, Infinity, Infinity), new Vector3(-Infinity, -Infinity, -Infinity)];
    builtOf(pieces).forEach(({ data: { positions } }) => {
      for (let at = 0; at < (positions?.length ?? 0); at += 3) {
        const [x = 0, y = 0, z = 0] = [positions?.[at], positions?.[at + 1], positions?.[at + 2]];
        low.minimizeInPlaceFromFloats(x, y, z);
        high.maximizeInPlaceFromFloats(x, y, z);
      }
    });
    return low.x === Infinity ? Vector3.Zero() : low.add(high).scaleInPlace(0.5);
  };

  const paint = (name: string, pivot: TransformNode, pieces: readonly Piece[], lit: DrawnFamily["lit"]) =>
    builtOf(pieces).map(({ finish, data }) => {
      const mesh = new Mesh(`${name}-${finish.kind === "stamp" ? finish.kind : finish.name}`, game);
      data.applyToMesh(mesh);
      mesh.material = finishes(finish);
      mesh.parent = pivot;
      mesh.isPickable = false;
      mesh.hasVertexAlpha = false;
      const isSolid =
        finish.kind === "surface" && finish.name !== "shade" && finish.name !== "glow";
      mesh.receiveShadows = isSolid;
      mesh.metadata = { casts: isSolid, lit };
      return { mesh, finish };
    });

  const draw = (top: number, family: readonly number[]): DrawnFamily => {
    const lit: DrawnFamily["lit"] = { light: [], way: [], share: 0, panes: NO_PANES };
    const nodes = new Map<number, DrawnNode>();
    const places = new Map<number, { readonly frame: number; readonly place: Matrix }>();
    const pieces = new Map<number, Piece[]>();
    family.forEach((id, shift) => {
      const own = scene.graphics.get(id) ?? GRAPHIC;
      const { parent, position, turn, turns, shape, scale: size, material, color, rough } = own;
      const above = id === top || parent === null ? undefined : places.get(parent);
      const at = id === top ? Vector3.Zero() : new Vector3(...position);
      const place = Matrix.Compose(Vector3.One(), new Quaternion(...turn), at).multiply(
        above?.place ?? Matrix.Identity(),
      );
      const piece = { node: { shape, size, material, color, rough }, shift };
      if (above && !turns) {
        places.set(id, { frame: above.frame, place });
        pieces.get(above.frame)?.push({ ...piece, place });
        return;
      }
      const pivot = new TransformNode(id === top ? `graphic-${id}` : `graphic-${top}-${id}`, game);
      pivot.parent = above ? (nodes.get(above.frame)?.pivot ?? root) : root;
      const rest = new Quaternion();
      place.decompose(undefined, rest, pivot.position);
      pivot.rotationQuaternion = rest.clone();
      nodes.set(id, { pivot, turn: rest });
      places.set(id, { frame: id, place: Matrix.Identity() });
      pieces.set(id, [{ ...piece, place: Matrix.Identity() }]);
    });
    const meshes = [...nodes].flatMap(([frame, { pivot }]) => paint(pivot.name, pivot, pieces.get(frame) ?? [], lit));
    return { nodes, meshes, lit, middle: middleOf(pieces.get(top) ?? []) };
  };

  const light = ({ nodes, lit, middle: own }: DrawnGraphic, top: number, seconds: number) => {
    const pivot = nodes.get(top)?.pivot;
    if (!lights || !isStaged || !pivot) return;
    own.rotateByQuaternionToRef(pivot.rotationQuaternion ?? Quaternion.Identity(), middle).addInPlace(pivot.position);
    const isFirst = lit.light.length === 0;
    const found = lights.at([middle.x, middle.y, middle.z], isFirst);
    if (!found) return;
    lit.panes = found.panes;
    if (found.spot) easeLight(lit, found.spot, isFirst ? 1 : 1 - Math.exp(-seconds / SPOT.ease));
  };

  const repaint = () => {
    const next = lights?.isStaged();
    if (next === isStaged) return;
    isStaged = next;
    drawn.forEach(({ meshes }) =>
      meshes.forEach(({ mesh, finish }) => {
        mesh.material = finishes(finish);
      }),
    );
  };

  const hear = (at: number) => {
    lead = Math.max(lead, at - now());
  };

  const momentNow = () => now() + (lead > -Infinity ? lead : 0);

  const leftOf = (joining: Joining | undefined, moment: number): number =>
    joining ? 1 - bounceInOut((moment - joining.since) / JOINING.long) : 0;

  const placeOf = ({ places, joining }: DrawnGraphic, moment: number): Vector3 => {
    const place = readAt(places, moment);
    const left = leftOf(joining, moment);
    return joining && left !== 0 ? place.add(joining.shift.scale(left)) : place;
  };

  const turnAt = ({ turns, joining }: DrawnGraphic, moment: number): Quaternion => {
    const turn = readAt(turns, moment);
    const left = leftOf(joining, moment);
    return joining && left !== 0 ? Quaternion.Slerp(Quaternion.Identity(), joining.turn, left).multiply(turn) : turn;
  };

  const bentAt = ({ places, bends, soft, joining }: DrawnGraphic, moment: number): Folded | undefined => {
    const stretch = stretchAt(places, soft, moment);
    const left = leftOf(joining, moment);
    const foldedBy = (isOwn: boolean, before?: Bent): Bent | undefined => {
      const bentIn = (all: readonly Bend[]) => bentBy(all.filter((one) => (one.isOwn ?? false) === isOwn), moment, before);
      return joining && left !== 0 ? between(bentIn(bends), bentIn(joining.bends), left) : bentIn(bends);
    };
    const [own, bent] = [foldedBy(true), foldedBy(false, stretch)];
    return own || bent ? { own, bent } : undefined;
  };

  const update = () => {
    const moment = momentNow();
    const old = scene.expire(moment);
    if (old) show(old, moment);
    repaint();
    const seconds = game.getEngine().getDeltaTime() / 1000;
    drawn.forEach((own, top) => {
      const { nodes, angles } = own;
      const body = nodes.get(top);
      body?.pivot.position.copyFrom(placeOf(own, moment));
      body?.pivot.rotationQuaternion?.copyFrom(turnAt(own, moment));
      const bent = bentAt(own, moment);
      if (body && bent) bend(body.pivot, bent);
      else if (body?.pivot.isWorldMatrixFrozen) body.pivot.unfreezeWorldMatrix();
      angles.forEach(({ node, axis, angle }) => {
        if (!node.pivot.rotationQuaternion) return;
        Quaternion.RotationAxisToRef(axes[axis], readAt(angle, moment), spare);
        node.turn.multiplyToRef(spare, node.pivot.rotationQuaternion);
      });
      light(own, top, seconds);
    });
  };

  const erase = (top: number) => {
    drawn.get(top)?.nodes.get(top)?.pivot.dispose();
    drawn.delete(top);
  };

  const redraw = (top: number) => {
    const own = scene.graphics.get(top);
    if (!own) return;
    const { motion, bends, soft } = own;
    if (motion.length === 0) return erase(top);
    const family = drawn.get(top) ?? draw(top, scene.familyOf(top));
    const { nodes, meshes, lit, middle: center } = family;
    drawn.set(top, {
      nodes,
      meshes,
      lit,
      middle: center,
      bends,
      soft,
      places: placesOf(motion),
      turns: turnsOf(motion),
      angles: [...nodes].flatMap(([id, node]) => {
        const turning = scene.graphics.get(id)?.turning;
        return turning ? [{ node, axis: turning.axis, angle: anglesOf(turning) }] : [];
      }),
    });
  };

  const join = (top: number, before: Before | undefined, moment: number) => {
    const own = drawn.get(top);
    if (!own || !before) return;
    const shift = before.place.subtract(readAt(own.places, moment));
    const turn = before.turn.multiply(Quaternion.Inverse(readAt(own.turns, moment)));
    const angle = 2 * Math.acos(Math.min(1, Math.abs(turn.w)));
    const far = shift.length();
    if ((far <= JOINING.least && angle <= JOINING.least) || far >= JOINING.most) return;
    drawn.set(top, { ...own, joining: { since: moment, shift, turn, bends: before.bends } });
  };

  const show = ({ tops, gone }: Touched, moment: number) => {
    const before = tops.map((top) => {
      const own = drawn.get(top);
      return [top, own && { place: placeOf(own, moment), turn: turnAt(own, moment), bends: own.bends }] as const;
    });
    gone.forEach(erase);
    tops.forEach(redraw);
    before.forEach(([top, own]) => join(top, own, moment));
  };

  return {
    change({ at, ...sent }) {
      hear(at);
      const moment = momentNow();
      show(scene.change(sent, moment), moment);
      update();
    },
    moment: momentNow,
    hear,
    preview(id, offer, at) {
      const moment = momentNow();
      show(scene.preview(id, offer, at, moment), moment);
      update();
    },
    reveal: () => root.setEnabled(true),
    clear() {
      [...drawn.keys()].forEach(erase);
      scene.clear();
      built.clear();
      lead = -Infinity;
    },
    update,
  };
};
