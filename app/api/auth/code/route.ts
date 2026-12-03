import { requestEmailCode } from "@/lib/auth";
import { authJson, json } from "@/lib/http";
import type { Lang } from "@/lib/types";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const input = body as { email?: unknown; consent?: unknown; lang?: unknown };
  const lang: Lang = input.lang === "it" || input.lang === "fa" ? input.lang : "en";
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = (forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown").slice(0, 64);
  return authJson(async () => {
    const result = await requestEmailCode(input.email, input.consent === true, lang, ip);
    if (!result.ok) return { status: result.status, body: { error: result.error } };
    return { body: { ok: true } };
  });
}
