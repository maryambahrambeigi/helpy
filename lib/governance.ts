import "server-only";

import { getPool, resetDemoData } from "./db";
import type { Account, Role } from "./types";

const REASONS = new Set(["spam", "illegal", "privacy", "harm", "other"]);
const ROLES = new Set<Role>(["volunteer", "hub", "moderator", "admin"]);

export function isStaff(account: Account | null) {
  return account?.role === "admin" || account?.role === "moderator";
}

export async function fileReport(input: {
  needId: string;
  userId: string | null;
  reason: string;
  details: string;
}) {
  if (!REASONS.has(input.reason)) return { ok: false as const, error: "invalid", status: 400 };
  const pool = await getPool();
  const need = await pool.query("SELECT id FROM needs WHERE id = $1", [input.needId]);
  if (!need.rows[0]) return { ok: false as const, error: "not_found", status: 404 };
  await pool.query(
    `INSERT INTO content_reports (id, need_id, reporter_user_id, reason, details, status, created_at)
     VALUES ($1, $2, $3, $4, $5, 'open', $6)`,
    [crypto.randomUUID(), input.needId, input.userId, input.reason, input.details.slice(0, 500), new Date().toISOString()],
  );
  return { ok: true as const };
}

export async function moderationQueue() {
  const pool = await getPool();
  const reports = await pool.query<{
    id: string;
    need_id: string;
    reason: string;
    details: string;
    status: string;
    created_at: string | Date;
    place_en: string;
  }>(
    `SELECT r.id, r.need_id, r.reason, r.details, r.status, r.created_at, n.place_en
     FROM content_reports r JOIN needs n ON n.id = r.need_id
     WHERE r.status = 'open' ORDER BY r.created_at ASC LIMIT 100`,
  );
  const appeals = await pool.query(
    `SELECT id, action_id, user_id, message, status, created_at FROM appeals WHERE status = 'open' ORDER BY created_at ASC LIMIT 100`,
  );
  return {
    reports: reports.rows.map((row) => ({
      id: String(row.id),
      needId: String(row.need_id),
      reason: String(row.reason),
      details: String(row.details),
      placeEn: String(row.place_en),
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    })),
    appeals: appeals.rows.map((row) => ({
      id: String(row.id),
      actionId: row.action_id ? String(row.action_id) : null,
      userId: row.user_id ? String(row.user_id) : null,
      message: String(row.message),
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    })),
  };
}

export async function moderate(actor: Account, input: { reportId?: string; action: string; statement: string; userId?: string }) {
  const statement = input.statement.trim().slice(0, 800);
  if (statement.length < 8) return { ok: false as const, error: "statement_required", status: 400 };
  const pool = await getPool();
  const now = new Date().toISOString();
  if (input.action === "remove" && input.reportId) {
    const report = await pool.query<{ need_id: string }>("SELECT need_id FROM content_reports WHERE id = $1", [input.reportId]);
    const needId = report.rows[0]?.need_id;
    if (!needId) return { ok: false as const, error: "not_found", status: 404 };
    await pool.query("UPDATE needs SET removed_at = $1, removal_reason = $2, updated_at = $1 WHERE id = $3", [
      now,
      statement,
      needId,
    ]);
    await pool.query("UPDATE content_reports SET status = 'removed' WHERE id = $1", [input.reportId]);
    await pool.query(
      "INSERT INTO moderation_actions (id, need_id, user_id, action, statement, created_at) VALUES ($1, $2, $3, 'remove', $4, $5)",
      [crypto.randomUUID(), needId, actor.id, statement, now],
    );
    return { ok: true as const };
  }
  if (input.action === "restrict" && input.userId && actor.role === "admin") {
    await pool.query("UPDATE users SET restricted_at = $1, restriction_reason = $2 WHERE id = $3", [now, statement, input.userId]);
    await pool.query(
      "INSERT INTO moderation_actions (id, need_id, user_id, action, statement, created_at) VALUES ($1, NULL, $2, 'restrict', $3, $4)",
      [crypto.randomUUID(), input.userId, statement, now],
    );
    return { ok: true as const };
  }
  if (input.action === "dismiss" && input.reportId) {
    await pool.query("UPDATE content_reports SET status = 'dismissed' WHERE id = $1", [input.reportId]);
    await pool.query(
      "INSERT INTO moderation_actions (id, need_id, user_id, action, statement, created_at) VALUES ($1, NULL, $2, 'dismiss', $3, $4)",
      [crypto.randomUUID(), actor.id, statement, now],
    );
    return { ok: true as const };
  }
  return { ok: false as const, error: "invalid", status: 400 };
}

export async function fileAppeal(account: Account, message: string) {
  const text = message.trim().slice(0, 800);
  if (text.length < 8) return { ok: false as const, error: "invalid", status: 400 };
  const pool = await getPool();
  await pool.query(
    "INSERT INTO appeals (id, action_id, user_id, message, status, created_at) VALUES ($1, NULL, $2, $3, 'open', $4)",
    [crypto.randomUUID(), account.id, text, new Date().toISOString()],
  );
  return { ok: true as const };
}

export async function exportAccount(account: Account) {
  const pool = await getPool();
  const user = await pool.query("SELECT id, email, display_name, helper_code, role, consent_at, created_at FROM users WHERE id = $1", [
    account.id,
  ]);
  const needs = await pool.query(
    "SELECT id, category, place_en, place_it, place_fa, note_en, people_count, created_at, is_demo FROM needs WHERE reporter_user_id = $1",
    [account.id],
  );
  const claims = await pool.query(
    "SELECT id, need_id, quantity, status, created_at, delivered_at FROM claims WHERE user_id = $1",
    [account.id],
  );
  return { exportedAt: new Date().toISOString(), account: user.rows[0], requests: needs.rows, deliveries: claims.rows };
}

export async function deleteAccount(account: Account) {
  const pool = await getPool();
  await pool.query(
    `UPDATE needs SET reporter_name = NULL, reporter_phone = NULL, reporter_user_id = NULL, photo = NULL
     WHERE reporter_user_id = $1`,
    [account.id],
  );
  await pool.query("UPDATE claims SET volunteer_name = 'Removed volunteer', phone = NULL, user_id = NULL WHERE user_id = $1", [
    account.id,
  ]);
  await pool.query("DELETE FROM sessions WHERE user_id = $1", [account.id]);
  await pool.query("DELETE FROM users WHERE id = $1", [account.id]);
}

export async function setUserRole(email: string, role: string) {
  if (!ROLES.has(role as Role)) return { ok: false as const, error: "invalid", status: 400 };
  const pool = await getPool();
  const updated = await pool.query("UPDATE users SET role = $1 WHERE lower(email) = lower($2)", [role, email.trim()]);
  if ((updated.rowCount ?? 0) === 0) return { ok: false as const, error: "not_found", status: 404 };
  return { ok: true as const };
}

export async function reloadDemo() {
  await resetDemoData();
}
