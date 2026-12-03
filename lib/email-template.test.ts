import assert from "node:assert/strict";
import test from "node:test";
import { signInEmail } from "./email-template.ts";

test("sign-in email is a 6-digit code in the requested language", () => {
  const en = signInEmail("048213", "en");
  const it = signInEmail("048213", "it");
  const fa = signInEmail("048213", "fa");
  assert.match(en.subject, /HELPY/);
  assert.match(en.html, /048213/);
  assert.match(en.text, /10 minutes/);
  assert.match(it.html, /10 minuti/);
  assert.match(fa.html, /dir="rtl"/);
  assert.notEqual(en.subject, it.subject);
  assert.notEqual(en.subject, fa.subject);
});
