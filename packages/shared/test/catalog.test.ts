import assert from "node:assert/strict";
import { test } from "node:test";
import {
  RepeatedEntryError,
  UnknownIdError,
  UnlistedEntryError,
} from "../src/catalog/errors/catalog.js";
import { createCatalog } from "../src/catalog/factories/catalog.js";
import { identityOf } from "../src/catalog/rules/identity.js";

const [leather, rubber, oak] = [{ grip: 1 }, { grip: 2 }, { grip: 1 }];

test("an entry has the same identifier wherever it is listed, and whatever comes before it", () => {
  const one = createCatalog({ balls: { leather, rubber }, woods: { oak } });
  const other = createCatalog({ woods: { oak }, balls: { rubber, leather } });
  [leather, rubber, oak].forEach((entry) => {
    assert.equal(one.idOf(entry), other.idOf(entry));
    assert.equal(one.find(other.idOf(entry)), entry);
  });
  assert.equal(new Set(one.list().map(({ id }) => id)).size, 3);
});

test("an identifier comes from the place of the entry and survives being sent", () => {
  const { idOf, list } = createCatalog({ balls: { leather } });
  assert.equal(idOf(leather), identityOf("balls/leather"));
  assert.equal(identityOf("balls/leather"), 2251318083);
  assert.equal(JSON.parse(JSON.stringify(idOf(leather))), idOf(leather));
  assert.ok(Number.isInteger(idOf(leather)) && idOf(leather) >= 0 && idOf(leather) < 2 ** 32);
  assert.deepEqual(list().map(({ path }) => path), ["balls/leather"]);
});

test("what is not listed, or is listed twice, says so", () => {
  const { idOf, find } = createCatalog({ balls: { leather } });
  assert.throws(() => idOf(rubber), UnlistedEntryError);
  assert.throws(() => find(7), UnknownIdError);
  assert.throws(() => createCatalog({ balls: { leather }, toys: { leather } }), RepeatedEntryError);
});
