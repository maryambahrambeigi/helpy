import "server-only";

import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";
import { DEMO_NEEDS } from "./demo-seed";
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
  note_fa: string;
  place_en: string;
  place_fa: string;
  lat: number | string;
  lng: number | string;
  reporter_name: string | null;
  reporter_phone: string | null;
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
`;

const globalForDb = globalThis as unknown as { __helpyPool?: Promise<Pool> };

const NEED_SELECT = `
  SELECT
    id, client_id, category, unit, quantity_needed, quantity_delivered, urgency,
    note_en, note_fa, place_en, place_fa, lat, lng, reporter_name, reporter_phone,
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
    noteFa: String(row.note_fa ?? ""),
    placeEn: String(row.place_en),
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

async function seed(pool: Pool) {
  const count = await pool.query<{ c: string }>("SELECT COUNT(*) AS c FROM needs");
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
      const located: Place = {
        ...spot,
        en: demo.placeEn ?? spot.en,
        fa: demo.placeFa ?? spot.fa,
        lat: demo.lat ?? spot.lat,
        lng: demo.lng ?? spot.lng,
      };
      await client.query(
        `INSERT INTO needs (
          id, client_id, category, unit, quantity_needed, quantity_delivered, urgency,
          note_en, note_fa, photo, place_en, place_fa, lat, lng, reporter_name, reporter_phone,
          confirmations, is_demo, is_sos, created_at, updated_at
        ) VALUES (
          $1, NULL, $2, $3, $4, $5, $6,
          $7, $8, NULL, $9, $10, $11, $12, $13, NULL,
          $14, TRUE, $15, $16, $17
        )`,
        [
          demo.id,
          demo.category,
          demo.unit,
          demo.needed,
          demo.delivered,
          demo.urgency,
          demo.noteEn,
          demo.noteFa,
          located.en,
          located.fa,
          located.lat,
          located.lng,
          demo.reporter ?? null,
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
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function createPool() {
  const pool = new Pool(poolConfig(databaseUrl()));
  await migrate(pool);
  if (seedDemoEnabled()) await seed(pool);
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

export async function listNeeds() {
  const rows = await many<NeedRow>(`${NEED_SELECT} ORDER BY created_at DESC`);
  return rows.map(mapNeed);
}

export async function getNeed(id: string, deviceId = ""): Promise<NeedDetail | null> {
  const row = await one<NeedRow>(`${NEED_SELECT} WHERE id = $1`, [id]);
  if (!row) return null;
  const photoRow = await one<{ photo: string | null }>("SELECT photo FROM needs WHERE id = $1", [id]);
  const confirmed = await one<{ ok: number }>(
    "SELECT 1 AS ok FROM confirmations WHERE need_id = $1 AND device_id = $2",
    [id, deviceId],
  );
  const claims = (await many<ClaimRow>("SELECT * FROM claims WHERE need_id = $1 ORDER BY created_at DESC", [id])).map(
    (claim) => mapClaim(claim, deviceId),
  );
  return {
    ...mapNeed(row),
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
    message_fa: string;
    created_at: string | Date;
  }>("SELECT id, type, need_id, message_en, message_fa, created_at FROM events ORDER BY created_at DESC LIMIT $1", [
    limit,
  ]);
  return rows.map((row) => ({
    id: String(row.id),
    type: String(row.type),
    needId: row.need_id ? String(row.need_id) : null,
    messageEn: String(row.message_en),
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
  message: { en: string; fa: string },
  at: string,
) {
  await q(db, "INSERT INTO events (id, type, need_id, message_en, message_fa, created_at) VALUES ($1, $2, $3, $4, $5, $6)", [
    crypto.randomUUID(),
    type,
    needId,
    message.en,
    message.fa,
    at,
  ]);
}

function changed(result: QueryResult) {
  return result.rowCount ?? 0;
}

async function applyCreate(
  db: PoolClient,
  op: Extract<SyncOp, { type: "create" }>,
  userId: string | null,
): Promise<SyncResult> {
  const existing = await q<{ id: string }>(db, "SELECT id FROM needs WHERE client_id = $1", [op.clientId]);
  if (existing.rows[0]) return { id: op.id, ok: true, needId: String(existing.rows[0].id), already: true };
  const category = inSet(op.category, CATEGORIES);
  const unit = inSet(op.unit, UNITS);
  const urgency = inSet(op.urgency, URGENCIES);
  const quantity = integer(op.quantityNeeded, 1, 100_000);
  if (quantity == null) fail("bad_quantity");
  const note = clean(op.note, 280);
  const placeEn = clean(op.placeEn, 80);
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
      note_en, note_fa, photo, place_en, place_fa, lat, lng, reporter_name, reporter_phone,
      people_count, reporter_user_id, confirmations, is_demo, is_sos, created_at, updated_at
    ) VALUES (
      $1, $2, $3, $4, $5, 0, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, 0, FALSE, $18, $19, $20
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
      photo,
      placeEn,
      placeFa,
      lat,
      lng,
      name,
      phone,
      peopleCount,
      userId,
      isSos,
      now,
      now,
    ],
  );
  await insertEvent(db, isSos ? "sos" : "report", needId, reportEvent({ isSos, quantityNeeded: quantity, unit, placeEn, placeFa }), now);
  return { id: op.id, ok: true, needId };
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

async function applyOne(op: SyncOp, userId: string | null): Promise<SyncResult> {
  if (!op || typeof op !== "object" || typeof op.type !== "string" || typeof op.id !== "string") fail("invalid");
  idOf(op.id);
  if ("clientId" in op && op.clientId) idOf(op.clientId);
  return withTx(async (db) => {
    if (op.type === "create") return applyCreate(db, op, userId);
    if (op.type === "confirm") return applyConfirm(db, op);
    if (op.type === "claim") return applyClaim(db, op, userId);
    if (op.type === "deliver") return applyDeliver(db, op);
    fail("invalid");
  });
}

const KNOWN = new Set(["not_found", "too_much", "invalid", "not_your_claim", "photo_too_large", "bad_quantity", "database_not_configured"]);

export async function applySync(ops: SyncOp[], userId: string | null = null): Promise<SyncResult[]> {
  const results: SyncResult[] = [];
  for (const op of ops) {
    try {
      results.push(await applyOne(op, userId));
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
