import { verifyEmailCode } from "@/lib/auth";
import { authJson, json } from "@/lib/http";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const input = body as { email?: unknown; code?: unknown };
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = (forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown").slice(0, 64);
  return authJson(async () => {
    const result = await verifyEmailCode(input.email, input.code, ip);
    if (!result.ok) return { status: result.status, body: { error: result.error } };
    return { body: { account: result.account } };
  });
}
