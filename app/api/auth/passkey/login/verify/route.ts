import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { currentAccount } from "@/lib/auth";
import { verifyAuthentication } from "@/lib/passkeys";
import { authJson, json } from "@/lib/http";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const input = body as { response?: AuthenticationResponseJSON };
  if (!input.response) return json({ error: "invalid" }, 400);
  return authJson(async () => {
    const result = await verifyAuthentication(request, input.response!);
    if (!result.ok) return { status: result.status, body: { error: result.error } };
    const account = await currentAccount();
    return { body: { account } };
  });
}
