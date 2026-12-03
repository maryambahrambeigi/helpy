import "server-only";

import { createHash, createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import type { PoolClient } from "pg";
import { getPool } from "./db";
import { signInEmail } from "./email-template";
import { sessionSecret } from "./session-secret";
import type { Account, Category, Lang, ProfileDelivery, ProfileRequest, Role, Unit } from "./types";

const scryptAsync = promisify(scrypt);
const COOKIE = "helpy_session";
const SESSION_DAYS = 30;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_EMAIL = 8;
const MAX_PER_IP = 20;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export type AuthResult = { ok: true; account: Account } | { ok: false; error: string; status: number };

type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  display_name: string | null;
  helper_code: string;
  role?: string | null;
  restricted_at?: string | Date | null;
  restriction_reason?: string | null;
};

let dummyHash: string | null = null;

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

function clean(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F]/g, "").trim().slice(0, max);
}

function emailOf(value: unknown) {
  const email = clean(value, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function sign(token: string, secret: string) {
  const mac = createHmac("sha256", secret).update(token).digest("base64url");
  return `${token}.${mac}`;
}

function unsign(value: string, secret: string) {
  const dot = value.lastIndexOf(".");
  if (dot <= 0) return null;
  const token = value.slice(0, dot);
  const mac = value.slice(dot + 1);
  const expected = createHmac("sha256", secret).update(token).digest("base64url");
  const left = Buffer.from(mac);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  if (!/^[A-Za-z0-9_-]{20,200}$/.test(token)) return null;
  return token;
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = (await scryptAsync(password, salt, 32)) as Buffer;
  return `scrypt$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [kind, saltB64, hashB64] = stored.split("$");
  if (kind !== "scrypt" || !saltB64 || !hashB64) return false;
  const salt = Buffer.from(saltB64, "base64url");
  const expected = Buffer.from(hashB64, "base64url");
  if (salt.length === 0 || expected.length === 0) return false;
  const actual = (await scryptAsync(password, salt, expected.length)) as Buffer;
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

async function burnPasswordTime() {
  if (!dummyHash) dummyHash = await hashPassword("not-a-real-password");
  await verifyPassword("not-a-real-password", dummyHash);
}

function helperCode() {
  let code = "H-";
  for (let i = 0; i < 6; i += 1) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

function configuredAdmin(email: string) {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
    .includes(email);
}

function accountOf(row: {
  id: string;
  email: string;
  display_name: string | null;
  helper_code: string;
  role?: string | null;
  restricted_at?: string | Date | null;
  restriction_reason?: string | null;
}): Account {
  const displayName = row.display_name ? String(row.display_name).trim() : "";
  const role = (row.role === "admin" || row.role === "moderator" || row.role === "hub" || row.role === "volunteer"
    ? row.role
    : "volunteer") as Role;
  return {
    id: String(row.id),
    email: String(row.email),
    displayName: displayName || null,
    helperCode: String(row.helper_code),
    role: configuredAdmin(String(row.email)) ? "admin" : role,
    restricted: Boolean(row.restricted_at),
    restrictionReason: row.restriction_reason ? String(row.restriction_reason) : null,
  };
}

async function setSessionCookie(token: string) {
  const secret = sessionSecret();
  if (!secret) return false;
  const jar = await cookies();
  jar.set(COOKIE, sign(token, secret), cookieOptions(SESSION_DAYS * 24 * 60 * 60));
  return true;
}

async function clearSessionCookie() {
  const jar = await cookies();
  jar.set(COOKIE, "", cookieOptions(0));
}

async function readToken() {
  const secret = sessionSecret();
  if (!secret) return null;
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (!raw) return null;
  return unsign(raw, secret);
}

function pgConstraint(error: unknown) {
  if (typeof error !== "object" || !error || !("code" in error)) return "";
  if ((error as { code?: string }).code !== "23505") return "";
  return String((error as { constraint?: string }).constraint ?? "");
}

async function withTx<T>(fn: (db: PoolClient) => Promise<T>) {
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
      // Surface the original error.
    }
    throw error;
  } finally {
    db.release();
  }
}

async function openSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const pool = await getPool();
  await pool.query("DELETE FROM sessions WHERE user_id = $1 OR expires_at < $2", [userId, now.toISOString()]);
  await pool.query("INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES ($1, $2, $3, $4)", [
    sha256(token),
    userId,
    expires,
    now.toISOString(),
  ]);
  const saved = await setSessionCookie(token);
  if (!saved) {
    await pool.query("DELETE FROM sessions WHERE id = $1", [sha256(token)]);
    return false;
  }
  return true;
}

export async function currentAccount(): Promise<Account | null> {
  const token = await readToken();
  if (!token) return null;
  const pool = await getPool();
  const result = await pool.query<UserRow>(
    `SELECT u.id, u.email, u.password_hash, u.display_name, u.helper_code, u.role, u.restricted_at, u.restriction_reason
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id = $1 AND s.expires_at > $2`,
    [sha256(token), new Date().toISOString()],
  );
  const row = result.rows[0];
  if (!row) return null;
  return accountOf(row);
}

async function attemptCount(column: "email" | "ip", value: string, since: string) {
  const pool = await getPool();
  const result = await pool.query<{ c: string }>(
    `SELECT COUNT(*) AS c FROM login_attempts WHERE ${column} = $1 AND created_at > $2`,
    [value, since],
  );
  return Number(result.rows[0]?.c ?? 0);
}

async function tooManyAttempts(email: string, ip: string) {
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const [byEmail, byIp] = await Promise.all([attemptCount("email", email, since), attemptCount("ip", ip, since)]);
  return byEmail >= MAX_PER_EMAIL || byIp >= MAX_PER_IP;
}

async function recordAttempt(email: string, ip: string) {
  const pool = await getPool();
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  await pool.query("DELETE FROM login_attempts WHERE created_at < $1", [cutoff]);
  await pool.query("INSERT INTO login_attempts (id, email, ip, created_at) VALUES ($1, $2, $3, $4)", [
    crypto.randomUUID(),
    email.slice(0, 254),
    ip.slice(0, 64),
    new Date().toISOString(),
  ]);
}

function unavailable(): AuthResult {
  return { ok: false, error: "session_unavailable", status: 503 };
}

export async function signUp(input: {
  email?: unknown;
  password?: unknown;
  displayName?: unknown;
  consent?: unknown;
}): Promise<AuthResult> {
  if (!sessionSecret()) return unavailable();
  if (input.consent !== true) return { ok: false, error: "consent_required", status: 400 };
  const email = emailOf(input.email);
  if (!email) return { ok: false, error: "bad_email", status: 400 };
  const password = typeof input.password === "string" ? input.password : "";
  if (password.length < 8 || password.length > 200) return { ok: false, error: "password_short", status: 400 };
  const displayName = clean(input.displayName, 60) || null;
  const passwordHash = await hashPassword(password);
  const now = new Date().toISOString();
  const role = configuredAdmin(email) ? "admin" : "volunteer";

  let account: Account | null = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = helperCode();
    const id = crypto.randomUUID();
    try {
      await withTx(async (db) => {
        await db.query(
          `INSERT INTO users (id, email, password_hash, display_name, helper_code, role, consent_at, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [id, email, passwordHash, displayName, code, role, now, now],
        );
      });
      account = { id, email, displayName, helperCode: code, role, restricted: false, restrictionReason: null };
      break;
    } catch (error) {
      const constraint = pgConstraint(error);
      if (!constraint) throw error;
      if (constraint.includes("helper")) continue;
      return { ok: false, error: "email_taken", status: 409 };
    }
  }
  if (!account) return { ok: false, error: "auth_failed", status: 500 };
  const opened = await openSession(account.id);
  if (!opened) return unavailable();
  return { ok: true, account };
}

export async function signIn(input: { email?: unknown; password?: unknown }, ip: string): Promise<AuthResult> {
  if (!sessionSecret()) return unavailable();
  const email = emailOf(input.email) ?? "invalid";
  const password = typeof input.password === "string" ? input.password : "";
  const safeIp = clean(ip, 64) || "unknown";
  if (await tooManyAttempts(email, safeIp)) return { ok: false, error: "rate_limited", status: 429 };

  const pool = await getPool();
  const found = email === "invalid" ? null : (await pool.query<UserRow>("SELECT * FROM users WHERE email = $1", [email])).rows[0];
  const matches = found ? await verifyPassword(password, found.password_hash) : false;
  if (!found) await burnPasswordTime();
  if (!found || !matches || email === "invalid") {
    await recordAttempt(email, safeIp);
    return { ok: false, error: "bad_credentials", status: 401 };
  }
  const opened = await openSession(found.id);
  if (!opened) return unavailable();
  return { ok: true, account: accountOf(found) };
}

export async function openSessionForUser(userId: string) {
  const pool = await getPool();
  const row = (await pool.query<UserRow>("SELECT * FROM users WHERE id = $1", [userId])).rows[0];
  if (!row || row.restricted_at) return false;
  return openSession(row.id);
}

export async function signOut() {
  const token = await readToken();
  if (token) {
    const pool = await getPool();
    await pool.query("DELETE FROM sessions WHERE id = $1", [sha256(token)]);
  }
  await clearSessionCookie();
}

export async function profileFor(account: Account) {
  const pool = await getPool();
  const requests = await pool.query<{
    id: string;
    category: string;
    unit: string;
    quantity_needed: number;
    quantity_delivered: number;
    place_en: string;
    place_fa: string;
    people_count: number | null;
    is_sos: boolean;
    created_at: string | Date;
  }>(
    `SELECT id, category, unit, quantity_needed, quantity_delivered, place_en, place_fa, people_count, is_sos, created_at
     FROM needs WHERE reporter_user_id = $1 ORDER BY created_at DESC LIMIT 100`,
    [account.id],
  );
  const deliveries = await pool.query<{
    id: string;
    need_id: string;
    quantity: number;
    delivered_at: string | Date | null;
    place_en: string;
    place_fa: string;
    unit: string;
    category: string;
  }>(
    `SELECT c.id, c.need_id, c.quantity, c.delivered_at, n.place_en, n.place_fa, n.unit, n.category
     FROM claims c JOIN needs n ON n.id = c.need_id
     WHERE c.user_id = $1 AND c.status = 'delivered'
     ORDER BY c.delivered_at DESC LIMIT 100`,
    [account.id],
  );
  const requestList: ProfileRequest[] = requests.rows.map((row) => ({
    id: String(row.id),
    category: row.category as Category,
    unit: row.unit as Unit,
    quantityNeeded: Number(row.quantity_needed),
    quantityDelivered: Number(row.quantity_delivered),
    placeEn: String(row.place_en),
    placeFa: String(row.place_fa),
    peopleCount: row.people_count == null ? null : Number(row.people_count),
    isSos: row.is_sos === true,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  }));
  const deliveryList: ProfileDelivery[] = deliveries.rows.map((row) => ({
    id: String(row.id),
    needId: String(row.need_id),
    placeEn: String(row.place_en),
    placeFa: String(row.place_fa),
    quantity: Number(row.quantity),
    unit: row.unit as Unit,
    category: row.category as Category,
    deliveredAt: row.delivered_at instanceof Date ? row.delivered_at.toISOString() : String(row.delivered_at ?? ""),
  }));
  return { requests: requestList, deliveries: deliveryList };
}

function codeDigest(email: string, code: string) {
  const secret = sessionSecret();
  if (!secret) return null;
  return createHmac("sha256", secret).update(`code:${email}:${code}`).digest("hex");
}

export async function requestEmailCode(emailRaw: unknown, consent: boolean, lang: Lang, ip: string) {
  if (!sessionSecret()) return unavailable();
  const email = emailOf(emailRaw);
  if (!email) return { ok: false as const, error: "bad_email", status: 400 };
  const safeIp = clean(ip, 64) || "unknown";
  if (await tooManyAttempts(`otp:${email}`, safeIp)) return { ok: false as const, error: "rate_limited", status: 429 };
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const digest = codeDigest(email, code);
  if (!digest) return unavailable();
  const pool = await getPool();
  const now = new Date();
  await recordAttempt(`otp:${email}`, safeIp);
  await pool.query("DELETE FROM email_codes WHERE email = $1", [email]);
  await pool.query(
    "INSERT INTO email_codes (id, email, code_hash, expires_at, created_at, consent) VALUES ($1, $2, $3, $4, $5, $6)",
    [crypto.randomUUID(), email, digest, new Date(now.getTime() + 10 * 60_000).toISOString(), now.toISOString(), consent],
  );
  const message = signInEmail(code, lang);
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (apiKey) {
    const from = process.env.RESEND_FROM?.trim() || "HELPY <onboarding@resend.dev>";
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [email], subject: message.subject, html: message.html, text: message.text }),
    });
    if (!response.ok) {
      console.error("Resend rejected the sign-in email.");
      await pool.query("DELETE FROM email_codes WHERE email = $1", [email]);
      return { ok: false as const, error: "auth_failed", status: 502 };
    }
  } else if (process.env.NODE_ENV !== "production") {
    console.info(`HELPY sign-in code for ${email}: ${code}`);
  } else {
    await pool.query("DELETE FROM email_codes WHERE email = $1", [email]);
    return { ok: false as const, error: "email_not_configured", status: 503 };
  }
  return { ok: true as const, status: 200 };
}

export async function verifyEmailCode(emailRaw: unknown, codeRaw: unknown, ip = "unknown"): Promise<AuthResult> {
  if (!sessionSecret()) return unavailable();
  const email = emailOf(emailRaw);
  const code = typeof codeRaw === "string" ? codeRaw.replace(/\D/g, "") : "";
  const safeIp = clean(ip, 64) || "unknown";
  if (!email || code.length !== 6) return { ok: false, error: "code_invalid", status: 401 };
  if (await tooManyAttempts(`otp-try:${email}`, safeIp)) return { ok: false, error: "rate_limited", status: 429 };
  const digest = codeDigest(email, code);
  if (!digest) return unavailable();
  const pool = await getPool();
  const row = (
    await pool.query<{ id: string; code_hash: string; consent: boolean }>(
      "SELECT id, code_hash, consent FROM email_codes WHERE email = $1 AND expires_at > $2 ORDER BY created_at DESC LIMIT 1",
      [email, new Date().toISOString()],
    )
  ).rows[0];
  const left = Buffer.from(digest);
  const right = Buffer.from(row?.code_hash ?? digest.replace(/./g, "0"));
  const match = row && left.length === right.length && timingSafeEqual(left, right);
  if (!row || !match) {
    await recordAttempt(`otp-try:${email}`, safeIp);
    return { ok: false, error: "code_invalid", status: 401 };
  }
  await pool.query("DELETE FROM email_codes WHERE email = $1", [email]);
  let user = (await pool.query<UserRow>("SELECT * FROM users WHERE email = $1", [email])).rows[0];
  if (!user) {
    if (!row.consent) return { ok: false, error: "consent_required", status: 400 };
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const role = configuredAdmin(email) ? "admin" : "volunteer";
    await pool.query(
      `INSERT INTO users (id, email, password_hash, display_name, helper_code, role, consent_at, created_at)
       VALUES ($1, $2, 'otp', NULL, $3, $4, $5, $6)`,
      [id, email, helperCode(), role, now, now],
    );
    user = (await pool.query<UserRow>("SELECT * FROM users WHERE id = $1", [id])).rows[0];
  }
  if (!user) return { ok: false, error: "auth_failed", status: 500 };
  if (user.restricted_at) return { ok: false, error: "restricted", status: 403 };
  const opened = await openSession(user.id);
  if (!opened) return unavailable();
  return { ok: true, account: accountOf(user) };
}
