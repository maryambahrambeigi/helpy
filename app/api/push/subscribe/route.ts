import { currentAccount } from "@/lib/auth";
import { pushConfigured, removePushSubscription, savePushSubscription } from "@/lib/push";
import { authJson, json } from "@/lib/http";
import type { Lang } from "@/lib/types";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const input = body as {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
    lat?: number | null;
    lng?: number | null;
    radiusKm?: number;
    lang?: Lang;
  };
  const endpoint = input.endpoint;
  const p256dh = input.keys?.p256dh;
  const authKey = input.keys?.auth;
  if (!endpoint || !p256dh || !authKey) return json({ error: "invalid" }, 400);
  return authJson(async () => {
    const account = await currentAccount();
    if (!account) return { status: 401, body: { error: "signed_out" } };
    if (!pushConfigured()) return { status: 404, body: { error: "push_unavailable" } };
    const lang: Lang = input.lang === "it" || input.lang === "fa" ? input.lang : "en";
    await savePushSubscription({
      userId: account.id,
      endpoint,
      p256dh,
      auth: authKey,
      lat: typeof input.lat === "number" ? input.lat : null,
      lng: typeof input.lng === "number" ? input.lng : null,
      radiusKm: Number(input.radiusKm ?? 40),
      lang,
    });
    return { body: { ok: true } };
  });
}

export async function DELETE(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const endpoint = String((body as { endpoint?: string }).endpoint ?? "");
  return authJson(async () => {
    const account = await currentAccount();
    if (!account) return { status: 401, body: { error: "signed_out" } };
    await removePushSubscription(account.id, endpoint);
    return { body: { ok: true } };
  });
}
