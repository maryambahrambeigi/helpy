import assert from "node:assert/strict";
import test from "node:test";
import { suggestCategory } from "./suggest.ts";

test("suggests a supply category and ignores symptom words", () => {
  assert.equal(suggestCategory("serve una stufa"), "heating");
  assert.equal(suggestCategory("water containers"), "water");
  assert.equal(suggestCategory("injured people"), null);
  assert.equal(suggestCategory("hi"), null);
});
