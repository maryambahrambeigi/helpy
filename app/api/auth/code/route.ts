import { requestEmailCode } from "@/lib/auth";
import { authJson, json } from "@/lib/http";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const input = body as { email?: unknown; consent?: unknown };
  return authJson(async () => {
    const result = await requestEmailCode(input.email, input.consent === true);
    if (!result.ok) return { status: result.status, body: { error: result.error } };
    return { body: { ok: true } };
  });
}
