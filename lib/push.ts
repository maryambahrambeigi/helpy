import "server-only";

import { sendNotification, setVapidDetails } from "web-push";
import { getPool } from "./db";
import { haversineKm } from "./format";
import type { Lang } from "./types";

type SubRow = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  lat: number | null;
  lng: number | null;
  radius_km: number;
  lang: string;
};

const COPY = {
  urgent: {
    en: (place: string) => ({ title: "Urgent request", body: `Someone near ${place} needs help now.` }),
    it: (place: string) => ({ title: "Richiesta urgente", body: `Vicino a ${place} serve aiuto adesso.` }),
    fa: (place: string) => ({ title: "درخواست فوری", body: `نزدیک ${place} همین حالا کمک لازم است.` }),
  },
  claim: {
    en: (place: string) => ({ title: "Someone is bringing help", body: `A volunteer claimed the request in ${place}.` }),
    it: (place: string) => ({ title: "Qualcuno porta aiuto", body: `Un volontario ha preso la richiesta a ${place}.` }),
    fa: (place: string) => ({ title: "کسی کمک می‌آورد", body: `یک همیار درخواست در ${place} را برداشت.` }),
  },
  deliver: {
    en: (place: string) => ({ title: "Aid was delivered", body: `A delivery was recorded in ${place}.` }),
    it: (place: string) => ({ title: "Aiuto consegnato", body: `Una consegna è stata registrata a ${place}.` }),
    fa: (place: string) => ({ title: "کمک تحویل شد", body: `یک تحویل در ${place} ثبت شد.` }),
  },
} as const;

export function pushConfigured() {
  return Boolean(
    process.env.VAPID_PUBLIC_KEY?.trim() && process.env.VAPID_PRIVATE_KEY?.trim() && process.env.VAPID_SUBJECT?.trim(),
  );
}

function client() {
  if (!pushConfigured()) return false;
  setVapidDetails(
    process.env.VAPID_SUBJECT!.trim(),
    process.env.VAPID_PUBLIC_KEY!.trim(),
    process.env.VAPID_PRIVATE_KEY!.trim(),
  );
  return true;
}

async function send(row: SubRow, payload: { title: string; body: string; url: string }) {
  try {
    await sendNotification(
      { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
      JSON.stringify(payload),
    );
  } catch (error) {
    const status = typeof error === "object" && error && "statusCode" in error ? Number(error.statusCode) : 0;
    if (status === 404 || status === 410) {
      const pool = await getPool();
      await pool.query("DELETE FROM push_subscriptions WHERE id = $1", [row.id]);
    } else {
      console.error("Push notification failed.");
    }
  }
}

function langOf(value: string): Lang {
  return value === "it" || value === "fa" ? value : "en";
}

export async function savePushSubscription(input: {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  lat: number | null;
  lng: number | null;
  radiusKm: number;
  lang: Lang;
}) {
  if (!pushConfigured()) return false;
  const pool = await getPool();
  const radius = Math.min(200, Math.max(5, Math.round(input.radiusKm || 40)));
  await pool.query(
    `INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth, lat, lng, radius_km, lang, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     ON CONFLICT (endpoint) DO UPDATE SET
       user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth,
       lat = EXCLUDED.lat, lng = EXCLUDED.lng, radius_km = EXCLUDED.radius_km, lang = EXCLUDED.lang`,
    [
      crypto.randomUUID(),
      input.userId,
      input.endpoint,
      input.p256dh,
      input.auth,
      input.lat,
      input.lng,
      radius,
      input.lang,
      new Date().toISOString(),
    ],
  );
  return true;
}

export async function removePushSubscription(userId: string, endpoint: string) {
  const pool = await getPool();
  await pool.query("DELETE FROM push_subscriptions WHERE user_id = $1 AND endpoint = $2", [userId, endpoint]);
}

export async function notifyUrgentNeed(needId: string) {
  if (!client()) return;
  const pool = await getPool();
  const need = (
    await pool.query<{ place_en: string; place_it: string; place_fa: string; lat: number; lng: number; urgency: string; is_sos: boolean }>(
      "SELECT place_en, place_it, place_fa, lat, lng, urgency, is_sos FROM needs WHERE id = $1 AND removed_at IS NULL",
      [needId],
    )
  ).rows[0];
  if (!need) return;
  if (!need.is_sos && need.urgency !== "critical" && need.urgency !== "high") return;
  const subs = await pool.query<SubRow>(
    "SELECT id, endpoint, p256dh, auth, lat, lng, radius_km, lang FROM push_subscriptions WHERE urgent = TRUE AND lat IS NOT NULL AND lng IS NOT NULL",
  );
  await Promise.all(
    subs.rows
      .filter((row) => haversineKm(Number(row.lat), Number(row.lng), Number(need.lat), Number(need.lng)) <= Number(row.radius_km))
      .map((row) => {
        const lang = langOf(row.lang);
        const place = lang === "fa" ? need.place_fa : lang === "it" ? need.place_it || need.place_en : need.place_en;
        const text = COPY.urgent[lang](place);
        return send(row, { ...text, url: `/needs/${needId}` });
      }),
  );
}

export async function notifyRequester(needId: string, kind: "claim" | "deliver") {
  if (!client()) return;
  const pool = await getPool();
  const need = (
    await pool.query<{ reporter_user_id: string | null; place_en: string; place_it: string; place_fa: string }>(
      "SELECT reporter_user_id, place_en, place_it, place_fa FROM needs WHERE id = $1",
      [needId],
    )
  ).rows[0];
  if (!need?.reporter_user_id) return;
  const subs = await pool.query<SubRow>(
    "SELECT id, endpoint, p256dh, auth, lat, lng, radius_km, lang FROM push_subscriptions WHERE user_id = $1 AND updates = TRUE",
    [need.reporter_user_id],
  );
  await Promise.all(
    subs.rows.map((row) => {
      const lang = langOf(row.lang);
      const place = lang === "fa" ? need.place_fa : lang === "it" ? need.place_it || need.place_en : need.place_en;
      const text = COPY[kind][lang](place);
      return send(row, { ...text, url: `/needs/${needId}` });
    }),
  );
}
