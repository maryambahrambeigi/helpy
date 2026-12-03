import "server-only";

import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";
import { DEMO_HUBS, DEMO_NEEDS } from "./demo-seed";
import { fuzzCoordinate } from "./geo";
import { claimEvent, confirmEvent, deliverEvent, reportEvent } from "./messages";
import { databaseUrl, poolConfig, seedDemoEnabled } from "./pg-config";
import { PLACES, type Place } from "./places";
import {
  CATEGORIES,
  UNITS,
  URGENCIES,
  type Category,
  type Claim,
  type FeedItem,
  type Need,
  type NeedDetail,
  type SyncOp,
  type SyncResult,
  type Unit,
  type Urgency,
} from "./types";

type NeedRow = {
  id: string;
  client_id: string | null;
  category: string;
  unit: string;
  quantity_needed: number | string;
  quantity_delivered: number | string;
  urgency: string;
  note_en: string;
  note_it: string | null;
  note_fa: string;
  place_en: string;
  place_it: string | null;
  place_fa: string;
  lat: number | string;
  lng: number | string;
  reporter_name: string | null;
  reporter_phone: string | null;
  reporter_device_id: string | null;
  reporter_user_id: string | null;
  removed_at: string | Date | null;
  removal_reason: string | null;
  confirmations: number | string;
  is_demo: boolean | number;
  is_sos: boolean | number;
  people_count: number | string | null;
  created_at: string | Date;
  updated_at: string | Date;
  has_photo?: boolean | number;
  quantity_claimed?: number | string;
  photo?: string | null;
};

type ClaimRow = {
  id: string;
  need_id: string;
  device_id: string;
  volunteer_name: string;
  phone: string | null;
  quantity: number | string;
  status: string;
  note: string | null;
  created_at: string | Date;
  delivered_at: string | Date | null;
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS needs (
  id TEXT PRIMARY KEY,
  client_id TEXT UNIQUE,
  category TEXT NOT NULL,
  unit TEXT NOT NULL,
  quantity_needed INTEGER NOT NULL,
  quantity_delivered INTEGER NOT NULL DEFAULT 0,
  urgency TEXT NOT NULL,
  note_en TEXT NOT NULL DEFAULT '',
  note_fa TEXT NOT NULL DEFAULT '',
  photo TEXT,
  place_en TEXT NOT NULL,
  place_fa TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  reporter_name TEXT,
  reporter_phone TEXT,
  confirmations INTEGER NOT NULL DEFAULT 0,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  is_sos BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS confirmations (
  need_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (need_id, device_id)
);
CREATE TABLE IF NOT EXISTS claims (
  id TEXT PRIMARY KEY,
  client_id TEXT UNIQUE,
  need_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  volunteer_name TEXT NOT NULL,
  phone TEXT,
  quantity INTEGER NOT NULL,
  status TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL,
  delivered_at TEXT
);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  need_id TEXT,
  message_en TEXT NOT NULL,
  message_fa TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_claims_need ON claims(need_id);
CREATE INDEX IF NOT EXISTS idx_claims_device ON claims(device_id, status);
CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at);
CREATE INDEX IF NOT EXISTS idx_needs_created ON needs(created_at);
ALTER TABLE needs ADD COLUMN IF NOT EXISTS people_count INTEGER;
ALTER TABLE needs ADD COLUMN IF NOT EXISTS reporter_user_id TEXT;
ALTER TABLE claims ADD COLUMN IF NOT EXISTS user_id TEXT;
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT,
  helper_code TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS login_attempts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  ip TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_needs_reporter ON needs(reporter_user_id);
CREATE INDEX IF NOT EXISTS idx_claims_user ON claims(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON login_attempts(email, created_at);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts(ip, created_at);
ALTER TABLE needs ADD COLUMN IF NOT EXISTS note_it TEXT NOT NULL DEFAULT '';
ALTER TABLE needs ADD COLUMN IF NOT EXISTS place_it TEXT NOT NULL DEFAULT '';
ALTER TABLE needs ADD COLUMN IF NOT EXISTS reporter_device_id TEXT;
ALTER TABLE needs ADD COLUMN IF NOT EXISTS consent_at TEXT;
ALTER TABLE needs ADD COLUMN IF NOT EXISTS removed_at TEXT;
ALTER TABLE needs ADD COLUMN IF NOT EXISTS removal_reason TEXT;
ALTER TABLE needs ADD COLUMN IF NOT EXISTS anonymised_at TEXT;
ALTER TABLE events ADD COLUMN IF NOT EXISTS message_it TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'volunteer';
ALTER TABLE users ADD COLUMN IF NOT EXISTS consent_at TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS restricted_at TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS restriction_reason TEXT;
CREATE TABLE IF NOT EXISTS hubs (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_it TEXT NOT NULL,
  name_fa TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE TABLE IF NOT EXISTS content_reports (
  id TEXT PRIMARY KEY,
  need_id TEXT NOT NULL,
  reporter_user_id TEXT,
  reason TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS moderation_actions (
  id TEXT PRIMARY KEY,
  need_id TEXT,
  user_id TEXT,
  action TEXT NOT NULL,
  statement TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS appeals (
  id TEXT PRIMARY KEY,
  action_id TEXT,
  user_id TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS email_codes (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  consent BOOLEAN NOT NULL DEFAULT FALSE
);
ALTER TABLE email_codes ADD COLUMN IF NOT EXISTS consent BOOLEAN NOT NULL DEFAULT FALSE;
CREATE TABLE IF NOT EXISTS submission_attempts (
  id TEXT PRIMARY KEY,
  ip TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_content_reports_status ON content_reports(status, created_at);
CREATE TABLE IF NOT EXISTS passkeys (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  credential_id TEXT NOT NULL UNIQUE,
  public_key TEXT NOT NULL,
  counter BIGINT NOT NULL DEFAULT 0,
  transports TEXT,
  label TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS webauthn_challenges (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  challenge TEXT NOT NULL,
  kind TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  radius_km INTEGER NOT NULL DEFAULT 40,
  urgent BOOLEAN NOT NULL DEFAULT TRUE,
  updates BOOLEAN NOT NULL DEFAULT TRUE,
  lang TEXT NOT NULL DEFAULT 'en',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_passkeys_user ON passkeys(user_id);
CREATE INDEX IF NOT EXISTS idx_push_user ON push_subscriptions(user_id);
`;

const globalForDb = globalThis as unknown as { __helpyPool?: Promise<Pool> };

const NEED_SELECT = `
  SELECT
    id, client_id, category, unit, quantity_needed, quantity_delivered, urgency,
    note_en, note_it, note_fa, place_en, place_it, place_fa, lat, lng, reporter_name, reporter_phone,
    reporter_device_id, reporter_user_id, removed_at, removal_reason,
    confirmations, is_demo, is_sos, people_count, created_at, updated_at,
    (photo IS NOT NULL AND photo <> '') AS has_photo,
    COALESCE((SELECT SUM(quantity) FROM claims WHERE need_id = needs.id AND status = 'claimed'), 0) AS quantity_claimed
  FROM needs
`;

function iso(value: string | Date | null | undefined) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function flag(value: boolean | number) {
  return value === true || Number(value) === 1;
}

function mapNeed(row: NeedRow): Need {
  return {
    id: String(row.id),
    clientId: row.client_id ? String(row.client_id) : null,
    category: row.category as Category,
    unit: row.unit as Unit,
    quantityNeeded: Number(row.quantity_needed),
    quantityDelivered: Number(row.quantity_delivered),
    quantityClaimed: Number(row.quantity_claimed ?? 0),
    urgency: row.urgency as Urgency,
    noteEn: String(row.note_en ?? ""),
    noteIt: String(row.note_it ?? row.note_en ?? ""),
    noteFa: String(row.note_fa ?? ""),
    placeEn: String(row.place_en),
    placeIt: String(row.place_it || row.place_en),
    placeFa: String(row.place_fa),
    lat: Number(row.lat),
    lng: Number(row.lng),
    confirmations: Number(row.confirmations),
    isDemo: flag(row.is_demo),
    isSos: flag(row.is_sos),
    hasPhoto: flag(row.has_photo ?? false),
    peopleCount: row.people_count == null || row.people_count === "" ? null : Number(row.people_count),
    reporterName: row.reporter_name ? String(row.reporter_name) : null,
    reporterPhone: row.reporter_phone ? String(row.reporter_phone) : null,
    removed: Boolean(row.removed_at),
    removalReason: row.removal_reason ? String(row.removal_reason) : null,
    createdAt: iso(row.created_at) ?? "",
    updatedAt: iso(row.updated_at) ?? "",
  };
}

function mapClaim(row: ClaimRow, deviceId: string): Claim {
  return {
    id: String(row.id),
    needId: String(row.need_id),
    volunteerName: String(row.volunteer_name),
    phone: row.phone ? String(row.phone) : null,
    quantity: Number(row.quantity),
    status: row.status === "delivered" ? "delivered" : "claimed",
    note: row.note ? String(row.note) : null,
    createdAt: iso(row.created_at) ?? "",
    deliveredAt: iso(row.delivered_at),
    mine: row.device_id === deviceId,
  };
}

async function migrate(pool: Pool) {
  await pool.query(SCHEMA);
}

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 3600_000).toISOString();
}

async function seed(pool: Pool, force = false) {
  if (!force && process.env.SEED_DEMO === "false") return;
  const count = await pool.query<{ c: string }>("SELECT COUNT(*) AS c FROM needs WHERE is_demo = TRUE");
  if (Number(count.rows[0]?.c ?? 0) > 0) return;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const [index, demo] of DEMO_NEEDS.entries()) {
      const spot = PLACES.find((item) => item.id === demo.placeId);
      if (!spot) throw new Error(`missing place ${demo.placeId}`);
      const deliveredSum = demo.claims
        .filter((claim) => claim.status === "delivered")
        .reduce((sum, claim) => sum + claim.qty, 0);
      const transit = demo.claims
        .filter((claim) => claim.status === "claimed")
        .reduce((sum, claim) => sum + claim.qty, 0);
      if (deliveredSum !== demo.delivered || deliveredSum + transit > demo.needed) {
        throw new Error(`seed mismatch ${demo.id}`);
      }
      const created = hoursAgo(demo.hoursAgo);
      const located: Place = spot;
      await client.query(
        `INSERT INTO needs (
          id, client_id, category, unit, quantity_needed, quantity_delivered, urgency,
          note_en, note_it, note_fa, photo, place_en, place_it, place_fa, lat, lng, reporter_name, reporter_phone,
          people_count, confirmations, is_demo, is_sos, created_at, updated_at
        ) VALUES (
          $1, NULL, $2, $3, $4, $5, $6,
          $7, $8, $9, NULL, $10, $11, $12, $13, $14, NULL, NULL,
          $15, $16, TRUE, $17, $18, $19
        )`,
        [
          demo.id,
          demo.category,
          demo.unit,
          demo.needed,
          demo.delivered,
          demo.urgency,
          demo.noteEn,
          demo.noteIt,
          demo.noteFa,
          located.en,
          located.it,
          located.fa,
          located.lat,
          located.lng,
          demo.people,
          demo.confirms,
          Boolean(demo.isSos),
          created,
          created,
        ],
      );
      for (let i = 0; i < demo.confirms; i += 1) {
        await client.query(
          "INSERT INTO confirmations (need_id, device_id, created_at) VALUES ($1, $2, $3)",
          [demo.id, `demo-confirm-${index}-${i}`, hoursAgo(Math.max(1, demo.hoursAgo - 2))],
        );
      }
      const reported = reportEvent({
        isSos: Boolean(demo.isSos),
        quantityNeeded: demo.needed,
        unit: demo.unit,
        placeEn: located.en,
        placeFa: located.fa,
      });
      await client.query(
        "INSERT INTO events (id, type, need_id, message_en, message_fa, created_at) VALUES ($1, $2, $3, $4, $5, $6)",
        [`${demo.id}-reported`, demo.isSos ? "sos" : "report", demo.id, reported.en, reported.fa, created],
      );
      if (demo.confirms > 0) {
        const confirmed = confirmEvent({ name: null, placeEn: located.en, placeFa: located.fa });
        await client.query(
          "INSERT INTO events (id, type, need_id, message_en, message_fa, created_at) VALUES ($1, $2, $3, $4, $5, $6)",
          [
            `${demo.id}-confirmed`,
            "confirm",
            demo.id,
            confirmed.en,
            confirmed.fa,
            hoursAgo(Math.max(1, demo.hoursAgo - 1)),
          ],
        );
      }
      for (const [claimIndex, claim] of demo.claims.entries()) {
        const at = hoursAgo(claim.hoursAgo);
        await client.query(
          `INSERT INTO claims (
            id, client_id, need_id, device_id, volunteer_name, phone, quantity, status, note, created_at, delivered_at
          ) VALUES ($1, NULL, $2, 'demo-seed', $3, NULL, $4, $5, NULL, $6, $7)`,
          [
            `${demo.id}-claim-${claimIndex}`,
            demo.id,
            claim.name,
            claim.qty,
            claim.status,
            at,
            claim.status === "delivered" ? at : null,
          ],
        );
        const message =
          claim.status === "delivered"
            ? deliverEvent({ quantity: claim.qty, unit: demo.unit, placeEn: located.en, placeFa: located.fa })
            : claimEvent({
                name: claim.name,
                quantity: claim.qty,
                unit: demo.unit,
                placeEn: located.en,
                placeFa: located.fa,
              });
        await client.query(
          "INSERT INTO events (id, type, need_id, message_en, message_fa, created_at) VALUES ($1, $2, $3, $4, $5, $6)",
          [
            `${demo.id}-claim-event-${claimIndex}`,
            claim.status === "delivered" ? "deliver" : "claim",
            demo.id,
            message.en,
            message.fa,
            at,
          ],
        );
      }
    }
    for (const hub of DEMO_HUBS) {
      await client.query(
        `INSERT INTO hubs (id, name_en, name_it, name_fa, lat, lng, is_demo)
         VALUES ($1, $2, $3, $4, $5, $6, TRUE)
         ON CONFLICT (id) DO NOTHING`,
        [hub.id, hub.en, hub.it, hub.fa, hub.lat, hub.lng],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function anonymiseResolved(pool: Pool) {
  const cutoff = new Date(Date.now() - 365 * 24 * 3600_000).toISOString();
  const now = new Date().toISOString();
  await pool.query(
    `UPDATE needs SET
      reporter_name = NULL, reporter_phone = NULL, photo = NULL,
      reporter_user_id = NULL, reporter_device_id = NULL,
      note_en = '', note_it = '', note_fa = '', anonymised_at = $1
     WHERE anonymised_at IS NULL AND quantity_delivered >= quantity_needed AND updated_at < $2`,
    [now, cutoff],
  );
}

async function promoteConfiguredAdmins(pool: Pool) {
  const emails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  if (emails.length === 0) return;
  await pool.query("UPDATE users SET role = 'admin' WHERE lower(email) = ANY($1::text[])", [emails]);
}

async function createPool() {
  const pool = new Pool(poolConfig(databaseUrl()));
  await migrate(pool);
  await anonymiseResolved(pool);
  await promoteConfiguredAdmins(pool);
  await seed(pool);
  return pool;
}

export function getPool() {
  if (!globalForDb.__helpyPool) {
    globalForDb.__helpyPool = createPool().catch((error) => {
      globalForDb.__helpyPool = undefined;
      throw error;
    });
  }
  return globalForDb.__helpyPool;
}

async function one<T extends QueryResultRow>(sql: string, params: unknown[] = []) {
  const pool = await getPool();
  const result = await pool.query<T>(sql, params);
  return result.rows[0];
}

async function many<T extends QueryResultRow>(sql: string, params: unknown[] = []) {
  const pool = await getPool();
  const result = await pool.query<T>(sql, params);
  return result.rows;
}

export async function pingDatabase() {
  await one("SELECT 1 AS ok");
}

export function toPublicNeed(need: Need): Need {
  const fuzzy = fuzzCoordinate(need.lat, need.lng, need.id);
  return { ...need, lat: fuzzy.lat, lng: fuzzy.lng, reporterPhone: null, precise: false };
}

export async function listNeeds() {
  const rows = await many<NeedRow>(`${NEED_SELECT} WHERE removed_at IS NULL ORDER BY created_at DESC`);
  return rows.map((row) => toPublicNeed(mapNeed(row)));
}

export async function listHubs() {
  const rows = await many<{ id: string; name_en: string; name_it: string; name_fa: string; lat: number; lng: number; is_demo: boolean }>(
    "SELECT id, name_en, name_it, name_fa, lat, lng, is_demo FROM hubs ORDER BY name_en",
  );
  return rows.map((row) => ({
    id: String(row.id),
    nameEn: String(row.name_en),
    nameIt: String(row.name_it),
    nameFa: String(row.name_fa),
    lat: Number(row.lat),
    lng: Number(row.lng),
    isDemo: flag(row.is_demo),
  }));
}

export async function getNeed(
  id: string,
  viewer: { deviceId?: string; userId?: string | null; role?: string | null } = {},
): Promise<NeedDetail | null> {
  const deviceId = viewer.deviceId ?? "";
  const row = await one<NeedRow>(`${NEED_SELECT} WHERE id = $1`, [id]);
  if (!row) return null;
  const staff = viewer.role === "admin" || viewer.role === "moderator";
  const owner =
    Boolean(viewer.userId && row.reporter_user_id && viewer.userId === row.reporter_user_id) ||
    Boolean(deviceId && row.reporter_device_id && deviceId === row.reporter_device_id);
  if (row.removed_at && !staff && !owner) return null;
  const assigned = viewer.userId
    ? await one<{ ok: number }>("SELECT 1 AS ok FROM claims WHERE need_id = $1 AND user_id = $2", [id, viewer.userId])
    : undefined;
  const precise = staff || owner || Boolean(assigned);
  const photoRow = precise ? await one<{ photo: string | null }>("SELECT photo FROM needs WHERE id = $1", [id]) : undefined;
  const confirmed = await one<{ ok: number }>(
    "SELECT 1 AS ok FROM confirmations WHERE need_id = $1 AND device_id = $2",
    [id, deviceId],
  );
  const claims = (await many<ClaimRow>("SELECT * FROM claims WHERE need_id = $1 ORDER BY created_at DESC", [id])).map(
    (claim) => mapClaim(claim, deviceId),
  );
  const mapped = mapNeed(row);
  if (!precise) {
    const fuzzy = fuzzCoordinate(mapped.lat, mapped.lng, mapped.id);
    mapped.lat = fuzzy.lat;
    mapped.lng = fuzzy.lng;
    mapped.reporterPhone = null;
    mapped.precise = false;
  } else {
    mapped.precise = true;
  }
  return {
    ...mapped,
    photo: photoRow?.photo ? String(photoRow.photo) : null,
    confirmedByMe: Boolean(confirmed),
    claims,
  };
}

export async function listFeed(limit = 40): Promise<FeedItem[]> {
  const rows = await many<{
    id: string;
    type: string;
    need_id: string | null;
    message_en: string;
    message_it: string | null;
    message_fa: string;
    created_at: string | Date;
  }>("SELECT id, type, need_id, message_en, message_it, message_fa, created_at FROM events ORDER BY created_at DESC LIMIT $1", [
    limit,
  ]);
  return rows.map((row) => ({
    id: String(row.id),
    type: String(row.type),
    needId: row.need_id ? String(row.need_id) : null,
    messageEn: String(row.message_en),
    messageIt: String(row.message_it || row.message_en),
    messageFa: String(row.message_fa),
    createdAt: iso(row.created_at) ?? "",
  }));
}

export async function listDeviceClaims(deviceId: string) {
  if (!deviceId) return [];
  const rows = await many<
    ClaimRow & { place_en: string; place_fa: string; unit: string; category: string }
  >(
    `SELECT c.*, n.place_en, n.place_fa, n.unit, n.category
     FROM claims c JOIN needs n ON n.id = c.need_id
     WHERE c.device_id = $1 AND c.status = 'claimed'
     ORDER BY c.created_at DESC`,
    [deviceId],
  );
  return rows.map((row) => ({
    ...mapClaim(row, deviceId),
    placeEn: String(row.place_en),
    placeFa: String(row.place_fa),
    unit: row.unit as Unit,
    category: row.category as Category,
  }));
}

function fail(message: string): never {
  throw new Error(message);
}

function clean(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F]/g, "").trim().slice(0, max);
}

function integer(value: unknown, min: number, max: number) {
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isInteger(number) || number < min || number > max) return null;
  return number;
}

function idOf(value: unknown) {
  const text = clean(value, 80);
  if (!/^[A-Za-z0-9_.:-]{8,80}$/.test(text)) fail("invalid");
  return text;
}

function deviceOf(value: unknown) {
  const text = clean(value, 80);
  if (text.length < 8) fail("invalid");
  return text;
}

function photoOf(value: unknown) {
  if (value == null || value === "") return null;
  if (typeof value !== "string") fail("invalid");
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) fail("invalid");
  if (value.length > 550_000) fail("photo_too_large");
  return value;
}

function coord(value: unknown, min: number, max: number) {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number) || number < min || number > max) fail("invalid");
  return number;
}

function inSet<T extends string>(value: unknown, allowed: readonly T[]): T {
  if (typeof value === "string" && (allowed as readonly string[]).includes(value)) return value as T;
  fail("invalid");
}

async function withTx<T>(fn: (db: PoolClient) => Promise<T>): Promise<T> {
  const pool = await getPool();
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const result = await fn(db);
    await db.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await db.query("ROLLBACK");
    } catch {
      // The original error is the one to surface.
    }
    throw error;
  } finally {
    db.release();
  }
}

async function q<T extends QueryResultRow>(db: PoolClient, sql: string, params: unknown[] = []) {
  return db.query<T>(sql, params);
}

async function needBy(db: PoolClient, needId?: string, clientId?: string) {
  if (needId) {
    const row = await q<NeedRow>(db, "SELECT * FROM needs WHERE id = $1", [needId]);
    if (row.rows[0]) return row.rows[0];
  }
  if (clientId) {
    const row = await q<NeedRow>(db, "SELECT * FROM needs WHERE client_id = $1", [clientId]);
    if (row.rows[0]) return row.rows[0];
  }
  fail("not_found");
}

async function insertEvent(
  db: PoolClient,
  type: string,
  needId: string,
  message: { en: string; it?: string; fa: string },
  at: string,
) {
  await q(
    db,
    "INSERT INTO events (id, type, need_id, message_en, message_it, message_fa, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)",
    [crypto.randomUUID(), type, needId, message.en, message.it || message.en, message.fa, at],
  );
}

function changed(result: QueryResult) {
  return result.rowCount ?? 0;
}

async function applyCreate(
  db: PoolClient,
  op: Extract<SyncOp, { type: "create" }>,
  userId: string | null,
  ip: string,
): Promise<SyncResult> {
  const existing = await q<{ id: string }>(db, "SELECT id FROM needs WHERE client_id = $1", [op.clientId]);
  if (existing.rows[0]) return { id: op.id, ok: true, needId: String(existing.rows[0].id), already: true };
  if (!op.consent) fail("consent_required");
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const attempts = await q<{ c: string }>(
    db,
    "SELECT COUNT(*) AS c FROM submission_attempts WHERE ip = $1 AND created_at > $2",
    [ip || "unknown", since],
  );
  if (Number(attempts.rows[0]?.c ?? 0) >= 8) fail("rate_limited");
  const category = inSet(op.category, CATEGORIES);
  const unit = inSet(op.unit, UNITS);
  const urgency = inSet(op.urgency, URGENCIES);
  const quantity = integer(op.quantityNeeded, 1, 100_000);
  if (quantity == null) fail("bad_quantity");
  const note = clean(op.note, 280);
  const placeEn = clean(op.placeEn, 80);
  const placeIt = clean(op.placeIt, 80) || placeEn;
  const placeFa = clean(op.placeFa, 80);
  if (!placeEn || !placeFa) fail("invalid");
  const lat = coord(op.lat, -90, 90);
  const lng = coord(op.lng, -180, 180);
  const name = clean(op.reporterName, 60) || null;
  const phone = clean(op.reporterPhone, 24) || null;
  const photo = photoOf(op.photo);
  let peopleCount: number | null = null;
  if (op.peopleCount != null) {
    peopleCount = integer(op.peopleCount, 1, 1_000_000);
    if (peopleCount == null) fail("bad_quantity");
  }
  const isSos = Boolean(op.isSos);
  const now = new Date().toISOString();
  const needId = crypto.randomUUID();
  const storedNote = note || (isSos ? "Immediate assistance needed." : "");
  await q(
    db,
    `INSERT INTO needs (
      id, client_id, category, unit, quantity_needed, quantity_delivered, urgency,
      note_en, note_it, note_fa, photo, place_en, place_it, place_fa, lat, lng, reporter_name, reporter_phone,
      people_count, reporter_user_id, reporter_device_id, consent_at, confirmations, is_demo, is_sos, created_at, updated_at
    ) VALUES (
      $1, $2, $3, $4, $5, 0, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, 0, FALSE, $21, $22, $23
    )`,
    [
      needId,
      op.clientId,
      category,
      unit,
      quantity,
      isSos ? "critical" : urgency,
      storedNote,
      storedNote,
      storedNote,
      photo,
      placeEn,
      placeIt,
      placeFa,
      lat,
      lng,
      name,
      phone,
      peopleCount,
      userId,
      clean(op.deviceId, 80) || null,
      now,
      isSos,
      now,
      now,
    ],
  );
  await q(db, "INSERT INTO submission_attempts (id, ip, created_at) VALUES ($1, $2, $3)", [
    crypto.randomUUID(),
    (ip || "unknown").slice(0, 64),
    now,
  ]);
  const similar = await q<{ id: string }>(
    db,
    `SELECT id FROM needs
     WHERE id <> $1 AND category = $2 AND removed_at IS NULL AND quantity_delivered < quantity_needed
       AND lat BETWEEN $3 AND $4 AND lng BETWEEN $5 AND $6
     LIMIT 1`,
    [needId, category, lat - 0.012, lat + 0.012, lng - 0.012, lng + 0.012],
  );
  await insertEvent(
    db,
    isSos ? "sos" : "report",
    needId,
    reportEvent({ isSos, quantityNeeded: quantity, unit, placeEn, placeIt, placeFa }),
    now,
  );
  return { id: op.id, ok: true, needId, similarNeedId: similar.rows[0] ? String(similar.rows[0].id) : undefined };
}

async function applyConfirm(db: PoolClient, op: Extract<SyncOp, { type: "confirm" }>): Promise<SyncResult> {
  const need = await needBy(db, op.needId, op.needClientId);
  const deviceId = deviceOf(op.deviceId);
  const now = new Date().toISOString();
  const inserted = await q(
    db,
    `INSERT INTO confirmations (need_id, device_id, created_at) VALUES ($1, $2, $3)
     ON CONFLICT (need_id, device_id) DO NOTHING`,
    [need.id, deviceId, now],
  );
  const countRow = await q<{ c: string }>(db, "SELECT COUNT(*) AS c FROM confirmations WHERE need_id = $1", [need.id]);
  const confirmations = Number(countRow.rows[0]?.c ?? 0);
  await q(db, "UPDATE needs SET confirmations = $1, updated_at = $2 WHERE id = $3", [confirmations, now, need.id]);
  if (changed(inserted) === 0) {
    return { id: op.id, ok: true, needId: String(need.id), confirmations, already: true };
  }
  await insertEvent(
    db,
    "confirm",
    String(need.id),
    confirmEvent({
      name: clean(op.actorName, 60) || null,
      placeEn: String(need.place_en),
      placeFa: String(need.place_fa),
    }),
    now,
  );
  return { id: op.id, ok: true, needId: String(need.id), confirmations };
}

async function applyClaim(
  db: PoolClient,
  op: Extract<SyncOp, { type: "claim" }>,
  userId: string | null,
): Promise<SyncResult> {
  const existing = await q<{ id: string; need_id: string }>(db, "SELECT id, need_id FROM claims WHERE client_id = $1", [
    op.clientId,
  ]);
  if (existing.rows[0]) {
    return {
      id: op.id,
      ok: true,
      claimId: String(existing.rows[0].id),
      needId: String(existing.rows[0].need_id),
      already: true,
    };
  }
  const need = await needBy(db, op.needId, op.needClientId);
  const quantity = integer(op.quantity, 1, 100_000);
  if (quantity == null) fail("bad_quantity");
  const name = clean(op.volunteerName, 60);
  if (!name) fail("invalid");
  const deviceId = deviceOf(op.deviceId);
  const transit = await q<{ s: string }>(
    db,
    "SELECT COALESCE(SUM(quantity), 0) AS s FROM claims WHERE need_id = $1 AND status = 'claimed'",
    [need.id],
  );
  const remaining = Number(need.quantity_needed) - Number(need.quantity_delivered) - Number(transit.rows[0]?.s ?? 0);
  if (quantity > remaining) fail("too_much");
  const now = new Date().toISOString();
  const claimId = crypto.randomUUID();
  await q(
    db,
    `INSERT INTO claims (
      id, client_id, need_id, device_id, volunteer_name, phone, quantity, status, note, created_at, delivered_at, user_id
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'claimed', $8, $9, NULL, $10)`,
    [
      claimId,
      op.clientId,
      need.id,
      deviceId,
      name,
      clean(op.phone, 24) || null,
      quantity,
      clean(op.note, 180) || null,
      now,
      userId,
    ],
  );
  await q(db, "UPDATE needs SET updated_at = $1 WHERE id = $2", [now, need.id]);
  await insertEvent(
    db,
    "claim",
    String(need.id),
    claimEvent({
      name,
      quantity,
      unit: need.unit as Unit,
      placeEn: String(need.place_en),
      placeFa: String(need.place_fa),
    }),
    now,
  );
  return { id: op.id, ok: true, claimId, needId: String(need.id) };
}

async function applyDeliver(db: PoolClient, op: Extract<SyncOp, { type: "deliver" }>): Promise<SyncResult> {
  let claim: ClaimRow | undefined;
  if (op.claimId) {
    claim = (await q<ClaimRow>(db, "SELECT * FROM claims WHERE id = $1", [op.claimId])).rows[0];
  }
  if (!claim && op.claimClientId) {
    claim = (await q<ClaimRow>(db, "SELECT * FROM claims WHERE client_id = $1", [op.claimClientId])).rows[0];
  }
  if (!claim) fail("not_found");
  const deviceId = deviceOf(op.deviceId);
  if (claim.device_id !== deviceId) fail("not_your_claim");
  const need = await needBy(db, String(claim.need_id));
  if (claim.status === "delivered") {
    return { id: op.id, ok: true, claimId: String(claim.id), needId: String(need.id), already: true };
  }
  const now = new Date().toISOString();
  const updated = await q(
    db,
    "UPDATE claims SET status = 'delivered', delivered_at = $1 WHERE id = $2 AND status = 'claimed'",
    [now, claim.id],
  );
  if (changed(updated) === 0) {
    return { id: op.id, ok: true, claimId: String(claim.id), needId: String(need.id), already: true };
  }
  const delivered = Math.min(Number(need.quantity_needed), Number(need.quantity_delivered) + Number(claim.quantity));
  await q(db, "UPDATE needs SET quantity_delivered = $1, updated_at = $2 WHERE id = $3", [delivered, now, need.id]);
  await insertEvent(
    db,
    "deliver",
    String(need.id),
    deliverEvent({
      quantity: Number(claim.quantity),
      unit: need.unit as Unit,
      placeEn: String(need.place_en),
      placeFa: String(need.place_fa),
    }),
    now,
  );
  return { id: op.id, ok: true, claimId: String(claim.id), needId: String(need.id) };
}

async function applyOne(op: SyncOp, userId: string | null, ip: string, restricted: boolean): Promise<SyncResult> {
  if (!op || typeof op !== "object" || typeof op.type !== "string" || typeof op.id !== "string") fail("invalid");
  idOf(op.id);
  if ("clientId" in op && op.clientId) idOf(op.clientId);
  if (restricted && (op.type === "create" || op.type === "claim")) fail("restricted");
  return withTx(async (db) => {
    if (op.type === "create") return applyCreate(db, op, userId, ip);
    if (op.type === "confirm") return applyConfirm(db, op);
    if (op.type === "claim") return applyClaim(db, op, userId);
    if (op.type === "deliver") return applyDeliver(db, op);
    fail("invalid");
  });
}

const KNOWN = new Set([
  "not_found",
  "too_much",
  "invalid",
  "not_your_claim",
  "photo_too_large",
  "bad_quantity",
  "database_not_configured",
  "consent_required",
  "rate_limited",
  "restricted",
]);

export async function applySync(
  ops: SyncOp[],
  actor: { userId: string | null; restricted?: boolean } | null = null,
  ip = "unknown",
): Promise<SyncResult[]> {
  const results: SyncResult[] = [];
  for (const op of ops) {
    try {
      results.push(await applyOne(op, actor?.userId ?? null, ip, Boolean(actor?.restricted)));
    } catch (error) {
      const message = error instanceof Error ? error.message : "invalid";
      if (message === "database_not_configured") throw error;
      results.push({
        id: typeof op?.id === "string" ? op.id : "unknown",
        ok: false,
        error: KNOWN.has(message) ? message : "invalid",
      });
    }
  }
  return results;
}

export async function resetDemoData() {
  const pool = await getPool();
  await pool.query("DELETE FROM confirmations WHERE need_id IN (SELECT id FROM needs WHERE is_demo = TRUE)");
  await pool.query("DELETE FROM claims WHERE need_id IN (SELECT id FROM needs WHERE is_demo = TRUE)");
  await pool.query("DELETE FROM events WHERE need_id IN (SELECT id FROM needs WHERE is_demo = TRUE)");
  await pool.query("DELETE FROM content_reports WHERE need_id IN (SELECT id FROM needs WHERE is_demo = TRUE)");
  await pool.query("DELETE FROM needs WHERE is_demo = TRUE");
  await pool.query("DELETE FROM hubs WHERE is_demo = TRUE");
  await seed(pool, true);
}
