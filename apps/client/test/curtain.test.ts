import assert from "node:assert/strict";
import { test } from "node:test";
import { AWAITED, CURTAIN, isLate, isOver, type Waiting, waitedOn } from "../src/domain/rules/curtain.js";

const after = (seconds: number, frame: number, state: { isConnected: boolean; isReady: boolean }): Waiting =>
  Array.from({ length: Math.round(seconds / frame) }).reduce<Waiting>((own) => waitedOn(own, frame, state), AWAITED);

test("a game that is ready at once still enters slowly", () => {
  const ready = { isConnected: true, isReady: true };
  assert.equal(isOver(after(CURTAIN.least - 0.2, 1 / 60, ready)), false);
  assert.equal(isOver(after(CURTAIN.least + 0.1, 1 / 60, ready)), true);
});

test("the curtain waits for calm frames, but never for ever", () => {
  const building = { isConnected: true, isReady: false };
  assert.equal(isOver(after(CURTAIN.longest - 0.5, 1 / 60, building)), false);
  assert.equal(isOver(after(CURTAIN.longest + 0.5, 1 / 60, building)), true);
  assert.equal(isOver(after(CURTAIN.least + 0.5, 0.1, { isConnected: true, isReady: true })), false);
});

test("without a server the curtain stays and says so", () => {
  const alone = after(CURTAIN.late + 1, 1 / 30, { isConnected: false, isReady: false });
  assert.equal(isOver(alone), false);
  assert.equal(isLate(alone), true);
});
