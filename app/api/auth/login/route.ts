import { signIn } from "@/lib/auth";
import { authJson, json } from "@/lib/http";

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return ip.slice(0, 64);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const input = body as { email?: unknown; password?: unknown };
  return authJson(async () => {
    const result = await signIn(input, clientIp(request));
    if (!result.ok) return { status: result.status, body: { error: result.error } };
    return { body: { account: result.account } };
  });
}
