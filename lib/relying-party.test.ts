import assert from "node:assert/strict";
import test from "node:test";
import { relyingParty } from "./relying-party.ts";

test("relying party follows the request host when env is unset", () => {
  const previousId = process.env.WEBAUTHN_RP_ID;
  const previousOrigin = process.env.WEBAUTHN_ORIGIN;
  delete process.env.WEBAUTHN_RP_ID;
  delete process.env.WEBAUTHN_ORIGIN;
  const request = new Request("http://internal:10000/api/auth/passkey/login/options", {
    headers: { "x-forwarded-host": "helpy-31zg.onrender.com", "x-forwarded-proto": "https" },
  });
  assert.deepEqual(relyingParty(request), {
    rpID: "helpy-31zg.onrender.com",
    origin: "https://helpy-31zg.onrender.com",
    rpName: "HELPY",
  });
  if (previousId === undefined) delete process.env.WEBAUTHN_RP_ID;
  else process.env.WEBAUTHN_RP_ID = previousId;
  if (previousOrigin === undefined) delete process.env.WEBAUTHN_ORIGIN;
  else process.env.WEBAUTHN_ORIGIN = previousOrigin;
});
