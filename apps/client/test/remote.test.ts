import assert from "node:assert/strict";
import { test } from "node:test";
import type { Button, SentOffer, SentSignal } from "@rabbithxle/shared/remote/types/remote";
import type { SentGraphic } from "@rabbithxle/shared/scene/physical/types/graphic";
import { createButtons } from "../src/application/use-cases/press-button.js";
import { createSharePlayer } from "../src/application/use-cases/share-player.js";
import { LAYER } from "../src/domain/constants/remote.js";
import { createHand } from "../src/domain/factories/hand.js";
import { placedBefore } from "../src/domain/rules/offer.js";
import { createShownScene } from "../src/domain/factories/shown-scene.js";

const keyAt = (at: number, height: number) =>
  ({ at, position: [0, height, 0], arrives: [0, 0, 0], leaves: [0, 0, 0], turn: [0, 0, 0, 1] }) as const;

const still: SentGraphic = { id: 7, motion: [keyAt(0, 1)] };

const offer: SentOffer = {
  id: 40,
  button: "a",
  graphic: [{ id: 7, motion: [keyAt(80, 1), keyAt(300, 2)] }],
  gone: [],
};

const heights = (scene: ReturnType<typeof createShownScene>) =>
  scene.graphics.get(7)?.motion.map(({ at, position }) => [at, position[1]]);

const setup = () => {
  const scene = createShownScene();
  scene.change({ changed: { graphic: [still] }, gone: [] }, 1000);
  return scene;
};

test("a button is always sent, and with its offer only the first time", () => {
  const hand = createHand();
  const [sent, shown]: [SentSignal[], unknown[]] = [[], []];
  const { down, up, force } = createButtons(
    { press: async (signal) => void sent.push(signal) },
    hand,
    { moment: () => 500, preview: (id, own, at) => void shown.push([id, own.id, at]) },
    () => undefined,
    assert.ifError,
  );
  hand.deal({ offers: [offer], gone: [] });
  ["b", "a", "a"].forEach((own) => {
    down(own as Button);
    down(own as Button);
    up(own as Button);
  });
  assert.equal(force(), undefined);
  assert.deepEqual(sent, [
    { id: 1, button: "b", at: 500 },
    { id: 2, button: "a", at: 500, offer: 40 },
    { id: 3, button: "a", at: 500 },
  ]);
  assert.deepEqual(shown, [[2, 40, 500]]);
});

test("what is offered ahead is put where one looks, and the look goes with the button", () => {
  const hand = createHand();
  const [sent, shown]: [SentSignal[], SentOffer[]] = [[], []];
  const eyes = { position: [1, 1.25, 2], turn: Math.PI / 2, tilt: 0.5 } as const;
  const { down, up, force } = createButtons(
    { press: async (signal) => void sent.push(signal) },
    hand,
    { moment: () => 500, preview: (_id, own) => void shown.push(own) },
    () => eyes,
    assert.ifError,
  );
  hand.deal({ offers: [{ ...offer, graphic: [{ id: 7, motion: [keyAt(250, 0)] }], room: { ahead: 2, clear: 2 } }], gone: [] });
  down("a");
  up("a");
  assert.equal(force(), undefined);
  const [x = 0, y = 0, z = 0] = shown[0]?.graphic[0]?.motion?.[0]?.position ?? [];
  assert.ok(Math.abs(x - (1 + 2 * Math.cos(0.5))) < 1e-9);
  assert.ok(Math.abs(y - (1.25 - 2 * Math.sin(0.5))) < 1e-9 && Math.abs(z - 2) < 1e-9);
  assert.deepEqual(sent[0]?.eyes, eyes);
});

test("news of an offer that is already used do not bring it back", () => {
  const hand = createHand();
  hand.deal({ offers: [offer], gone: [] });
  assert.equal(hand.take("a")?.id, 40);
  hand.deal({ offers: [offer], gone: [], rooms: [{ id: 40, ahead: 1, clear: 1 }] });
  assert.equal(hand.take("a"), undefined);
});

test("an offer that is withdrawn cannot be shown", () => {
  const hand = createHand();
  hand.deal({ offers: [offer, { ...offer, id: 41, button: "b" }], gone: [] });
  hand.deal({ offers: [], gone: [40] });
  assert.equal(hand.take("a"), undefined);
  assert.equal(hand.take("b")?.id, 41);
  hand.deal({ offers: [offer], gone: [] });
  hand.clear();
  assert.equal(hand.take("a"), undefined);
});

test("a layer is seen from the press, and the truth is below, untouched", () => {
  const scene = setup();
  assert.deepEqual(scene.preview(1, offer, 1000, 1000), { tops: [7], gone: [] });
  assert.deepEqual(heights(scene), [[0, 1], [1079, 1], [1080, 1], [1300, 2]]);
  scene.change({ changed: {}, gone: [], settles: [1] }, 1100);
  assert.deepEqual(heights(scene), [[0, 1]]);
});

test("the truth that settles a layer takes its place in the same step", () => {
  const scene = setup();
  scene.preview(1, offer, 1000, 1000);
  const real = [keyAt(1080, 1), keyAt(1300, 2), keyAt(1800, 1)];
  const touched = scene.change({ changed: { graphic: [{ id: 7, motion: real }] }, gone: [], settles: [1] }, 1100);
  assert.deepEqual(touched, { tops: [7], gone: [] });
  assert.deepEqual(heights(scene)?.slice(-3), [[1080, 1], [1300, 2], [1800, 1]]);
});

test("news that settle nothing go below the layer", () => {
  const scene = setup();
  scene.preview(1, offer, 1000, 1000);
  scene.change({ changed: { graphic: [{ id: 7, color: "#112233" }] }, gone: [] }, 1010);
  assert.equal(scene.graphics.get(7)?.color, "#112233");
  assert.deepEqual(heights(scene)?.at(-1), [1300, 2]);
});

test("if something else moves what a layer shows, the layer lets go of it at once", () => {
  const scene = setup();
  scene.preview(1, { ...offer, graphic: [...offer.graphic, { id: 8, motion: [keyAt(80, 5)] }] }, 1000, 1000);
  const real = [keyAt(1010, 1), keyAt(1200, 3), keyAt(1800, 1)];
  assert.deepEqual(scene.change({ changed: { graphic: [{ id: 7, motion: real }] }, gone: [] }, 1050), { tops: [7], gone: [] });
  assert.deepEqual(heights(scene)?.slice(-3), [[1010, 1], [1200, 3], [1800, 1]]);
  assert.ok(scene.graphics.has(8));
  assert.deepEqual(scene.change({ changed: {}, gone: [], settles: [1] }, 1100), { tops: [], gone: [8] });
});

test("what the scene says about later does not touch a layer", () => {
  const scene = setup();
  scene.preview(1, offer, 1000, 1000);
  scene.change({ changed: { graphic: [{ id: 7, motion: [keyAt(5000, 1), keyAt(6000, 4)] }] }, gone: [] }, 1050);
  assert.ok(heights(scene)?.some(([at, height]) => at === 1300 && height === 2));
});

test("a layer can make things come and go, and all of it is undone", () => {
  const scene = setup();
  const touched = scene.preview(1, { graphic: [{ id: 90, motion: [keyAt(0, 3)] }], gone: [7] }, 1000, 1000);
  assert.deepEqual(touched, { tops: [90], gone: [7] });
  assert.deepEqual([...scene.graphics.keys()], [90]);
  assert.deepEqual(scene.change({ changed: {}, gone: [], settles: [1] }, 1050), { tops: [7], gone: [90] });
  assert.deepEqual([...scene.graphics.keys()], [7]);
});

test("a layer that nobody answers goes away by itself", () => {
  const scene = setup();
  scene.preview(1, offer, 1000, 1000);
  assert.equal(scene.expire(1000 + LAYER.patience), undefined);
  assert.deepEqual(scene.expire(1001 + LAYER.patience), { tops: [7], gone: [] });
  assert.deepEqual(heights(scene), [[0, 1]]);
});

test("each position that is sent brings back the time of the server", async () => {
  const heard: number[] = [];
  const share = createSharePlayer({ move: async () => 1234 }, (at) => void heard.push(at), assert.ifError);
  share({ position: [0, 0, 0], turn: 0, tilt: 0 });
  await new Promise((resolve) => setTimeout(resolve, 5));
  assert.deepEqual(heard, [1234]);
});

const PUSH = { from: 60, paces: [2, 10], long: 800 } as const;

test("a button that is held is thrown when it is let go, with the force it had", () => {
  const hand = createHand();
  const clock = { at: 500 };
  const [sent, shown]: [SentSignal[], number[]] = [[], []];
  const { down, up, cancel, force } = createButtons(
    { press: async (signal) => void sent.push(signal) },
    hand,
    { moment: () => clock.at, preview: (_id, _own, at) => void shown.push(at) },
    () => undefined,
    assert.ifError,
  );
  hand.deal({ offers: [{ ...offer, push: PUSH }], gone: [] });
  down("a");
  assert.deepEqual([shown.length, force()], [0, 0]);
  clock.at = 900;
  assert.equal(force(), 0.5);
  clock.at = 5000;
  assert.equal(force(), 1);
  up("a");
  assert.deepEqual([shown, force()], [[5000], undefined]);
  assert.deepEqual(sent, [
    { id: 1, button: "a", at: 500 },
    { id: 2, button: "a", at: 5000, isUp: true, offer: 40 },
  ]);
  down("a");
  cancel();
  up("a");
  assert.deepEqual([sent.length, force()], [3, undefined]);
});

test("what is pushed goes along the look, and stops where there is no more room", () => {
  const eyes = { position: [0, 1, 0], turn: Math.PI / 2, tilt: 0 } as const;
  const falling = [keyAt(60, 0), { ...keyAt(1060, -5), arrives: [0, -10, 0] as const }];
  const thrown = (clear: number, held: number) =>
    placedBefore({ ...offer, graphic: [{ id: 7, motion: falling }], room: { ahead: 1, clear }, push: PUSH }, eyes, held)
      .graphic[0]?.motion?.map(({ at, position }) => [at, ...position.map((own) => Math.round(own * 1000) / 1000)]);
  assert.deepEqual(thrown(50, 400), [[60, 1, 1, 0], [1060, 7, -4, 0]]);
  assert.deepEqual(thrown(50, 0), [[60, 1, 1, 0], [1060, 3, -4, 0]]);
  assert.deepEqual(thrown(4, 400), [[60, 1, 1, 0], [560, 4, -0.25, 0]]);
  const [, end] =
    placedBefore({ ...offer, graphic: [{ id: 7, motion: falling }], room: { ahead: 1, clear: 4 }, push: PUSH }, eyes, 400)
      .graphic[0]?.motion ?? [];
  end?.arrives.forEach((own, axis) => assert.ok(Math.abs(own - ([6, -5, 0][axis] ?? NaN)) < 1e-9));
  assert.deepEqual(end?.leaves, [0, 0, 0]);
});
