import assert from "node:assert/strict";
import test from "node:test";
import { haversineKm } from "./format.ts";
import { fuzzCoordinate } from "./geo.ts";

test("public coordinate stays within about 500 metres and does not jump", () => {
  const origin = { lat: 42.6286, lng: 13.2906 };
  const first = fuzzCoordinate(origin.lat, origin.lng, "demo-amatrice-blankets");
  const second = fuzzCoordinate(origin.lat, origin.lng, "demo-amatrice-blankets");
  assert.deepEqual(first, second);
  const km = haversineKm(origin.lat, origin.lng, first.lat, first.lng);
  assert.ok(km >= 0.25 && km <= 0.55, `distance ${km}`);
});
