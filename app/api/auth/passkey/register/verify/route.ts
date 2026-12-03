import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { currentAccount } from "@/lib/auth";
import { verifyRegistration } from "@/lib/passkeys";
import { authJson, json } from "@/lib/http";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const input = body as { response?: RegistrationResponseJSON; label?: string };
  const attestation = input.response;
  if (!attestation) return json({ error: "invalid" }, 400);
  return authJson(async () => {
    const account = await currentAccount();
    if (!account) return { status: 401, body: { error: "signed_out" } };
    const result = await verifyRegistration(request, account.id, attestation, String(input.label ?? ""));
    if (!result.ok) return { status: result.status, body: { error: result.error } };
    return { body: { ok: true } };
  });
}
