import assert from "node:assert/strict";
import { test } from "node:test";
import { beamOf, cornersOf } from "@rabbithxle/shared/scene/physical/rules/daylight";
import { formsOf } from "@rabbithxle/shared/scene/physical/rules/forms";
import { frameFacing } from "@rabbithxle/shared/scene/physical/rules/solids";
import type { Form } from "@rabbithxle/shared/scene/physical/types/form";
import type { ThingNode, ThingShape } from "@rabbithxle/shared/scene/physical/types/thing";
import { add, cross, dot, unit } from "@rabbithxle/shared/scene/space/rules/vector";
import type { Vector } from "@rabbithxle/shared/scene/space/types/vector";

const nodeOf = (shape: ThingShape, more: Partial<ThingNode> = {}): ThingNode => ({
  parent: null,
  position: [0, 0, 0],
  turn: [0, 0, 0, 1],
  turns: false,
  shape,
  size: [1, 1, 1],
  material: "paint",
  color: "#ffffff",
  rough: 0,
  ...more,
});

const trianglesOf = (forms: readonly Form[]) => forms.flatMap(({ triangles }) => triangles);

const volumeOf = (forms: readonly Form[]): number =>
  trianglesOf(forms).reduce(
    (sum, [one, two, three]) => sum - dot(one.point, cross(two.point, three.point)) / 6,
    0,
  );

const SOLIDS: readonly (readonly [string, ThingNode, volume: number, reach: number])[] = [
  ["a box", nodeOf({ kind: "box" }, { size: [2, 1, 0.5] }), 1, 1e-9],
  ["a box with soft edges", nodeOf({ kind: "box", bevel: 0.05 }, { size: [2, 1, 0.5] }), 0.98, 1e-2],
  ["a ball", nodeOf({ kind: "sphere" }), 0.45, 0.02],
  [
    "a disc",
    nodeOf({ kind: "lathe", profile: [[-0.1, 0], [-0.1, 0.5], [0.1, 0.5], [0.1, 0]] }),
    0.15,
    1e-3,
  ],
  [
    "a nut",
    nodeOf({ kind: "lathe", sides: 6, profile: [[-0.1, 0], [-0.1, 0.5], [0.1, 0.5], [0.1, 0]] }),
    0.13,
    1e-3,
  ],
  [
    "a plate",
    nodeOf({ kind: "plate", outline: [[0, 0], [1, 0], [0, 1]] }, { size: [0.2, 1, 1] }),
    0.1,
    1e-9,
  ],
];

test("each shape is closed, has the volume it should, and its faces look out", () => {
  SOLIDS.forEach(([name, node, volume, reach]) => {
    const forms = formsOf(node);
    assert.ok(Math.abs(volumeOf(forms) - volume) <= reach, `${name} has ${volumeOf(forms)}`);
    trianglesOf(forms).forEach((corners) => {
      const [one, two, three] = corners;
      const way = cross(add(two.point, one.point, -1), add(three.point, one.point, -1));
      if (Math.hypot(...way) < 1e-9) return;
      corners.forEach(({ normal }) => {
        assert.ok(Math.abs(Math.hypot(...normal) - 1) < 1e-6, name);
        assert.ok(dot(unit(way), normal) < 0.01, `${name} has a face that looks in`);
      });
    });
  });
});

test("the ends of a piece of wood show another grain, and those of the rest do not", () => {
  const names = (material: ThingNode["material"]) =>
    formsOf(nodeOf({ kind: "box", bevel: 0.01 }, { size: [2, 0.1, 0.2], material })).map(
      ({ finish }) => (finish.kind === "surface" ? finish.name : finish.kind),
    );
  assert.deepEqual(names("wood"), ["wood", "woodEnd"]);
  assert.deepEqual(names("metal"), ["metal"]);
});

test("the beam of a sun covers all its windows, and looks where it goes", () => {
  const openings = [-2, 3].map((x) => ({
    frame: frameFacing([x, 2, 12], [0, 0, -1]),
    size: [1.7, 2.3] as const,
    panes: [3, 4] as const,
  }));
  const toward: Vector = [-0.5, -0.4, -1];
  const { forward, right, up, center, half } = beamOf({ toward, openings });
  assert.ok(Math.abs(dot(forward, unit(toward)) - 1) < 1e-9);
  [dot(forward, right), dot(forward, up), dot(right, up)].forEach((own) =>
    assert.ok(Math.abs(own) < 1e-9),
  );
  openings.flatMap(cornersOf).forEach((corner) => {
    const away = add(corner, center, -1);
    assert.ok(Math.hypot(dot(away, right), dot(away, up)) < half);
  });
});

test("a rough piece is irregular, but it stays closed and always comes out the same", () => {
  SOLIDS.forEach(([name, node]) => {
    const rough = { ...node, rough: 0.02 };
    const forms = formsOf(rough, 7);
    assert.deepEqual(formsOf(rough, 7), forms);
    assert.notDeepEqual(formsOf(rough, 8), forms);
    const edges = new Map<string, number>();
    const keyOf = (point: Vector) => point.map((own) => own.toFixed(6)).join();
    trianglesOf(forms).forEach((corners) =>
      corners.forEach(({ point }, index) => {
        const next = corners[(index + 1) % 3]?.point ?? point;
        const [one, other] = [keyOf(point), keyOf(next)];
        const way = one < other ? 1 : -1;
        const key = way > 0 ? `${one}|${other}` : `${other}|${one}`;
        edges.set(key, (edges.get(key) ?? 0) + way);
      }),
    );
    assert.deepEqual([...edges.values()].filter((sum) => sum !== 0), [], `${name} has a hole`);
  });
});
