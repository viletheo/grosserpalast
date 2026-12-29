import assert from "node:assert/strict";
import { test } from "node:test";
import { createProfile } from "../src/application/use-cases/rename-player.js";
import { createIsOutdated } from "../src/infrastructure/adapters/page-version.js";
import { playerNameView } from "../src/presentation/views/player-id.js";

const createMemory = () => {
  let known = "";
  return { read: () => known, write: (name: string) => void (known = name) };
};

test("the name is said again after the connection comes back", async () => {
  const sent: string[] = [];
  const memory = createMemory();
  const profile = createProfile({ rename: async (name) => void sent.push(name) }, memory);
  await profile.repeat();
  await profile.rename("Theo");
  await profile.repeat();
  await createProfile({ rename: async (name) => void sent.push(`${name} again`) }, memory).repeat();
  assert.deepEqual(sent, ["Theo", "Theo", "Theo again"]);
});

test("a name the server did not take is not repeated", async () => {
  let isOpen = false;
  const sent: string[] = [];
  const profile = createProfile({
    async rename(name) {
      if (!isOpen) throw new Error("closed");
      sent.push(name);
    },
  }, createMemory());
  await assert.rejects(profile.rename("Theo"));
  isOpen = true;
  await profile.repeat();
  assert.deepEqual(sent, []);
});

test("a player without a name is called by the start of the id", () => {
  assert.equal(playerNameView({ id: "0123456789" }), "01234567");
  assert.equal(playerNameView({ id: "0123456789", name: "Theo" }), "Theo");
});

test("a page is old when the server gives another script", async () => {
  const page = async () => '<script type="module" src="/assets/index-new.js"></script>';
  assert.equal(await createIsOutdated("https://game.test/assets/index-new.js", page)(), false);
  assert.equal(await createIsOutdated("https://game.test/assets/index-old.js", page)(), true);
});
