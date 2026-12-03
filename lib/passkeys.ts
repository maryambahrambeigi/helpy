import "server-only";

import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import { cookies } from "next/headers";
import { getPool } from "./db";
import { openSessionForUser } from "./auth";
import { relyingParty } from "./relying-party";

const CHALLENGE_COOKIE = "helpy_webauthn";

type StoredKey = {
  id: string;
  user_id: string;
  credential_id: string;
  public_key: string;
  counter: number | string;
  transports: string | null;
  label: string | null;
  created_at: string | Date;
};

function bytesOf(text: string) {
  return Uint8Array.from(Buffer.from(text));
}

async function saveChallenge(userId: string | null, challenge: string, kind: string) {
  const pool = await getPool();
  const now = new Date();
  const id = crypto.randomUUID();
  await pool.query("DELETE FROM webauthn_challenges WHERE expires_at < $1", [now.toISOString()]);
  await pool.query(
    "INSERT INTO webauthn_challenges (id, user_id, challenge, kind, expires_at) VALUES ($1, $2, $3, $4, $5)",
    [id, userId, challenge, kind, new Date(now.getTime() + 5 * 60_000).toISOString()],
  );
  const jar = await cookies();
  jar.set(CHALLENGE_COOKIE, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 300,
  });
}

async function takeChallenge(kind: string) {
  const jar = await cookies();
  const id = jar.get(CHALLENGE_COOKIE)?.value;
  jar.set(CHALLENGE_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  if (!id) return null;
  const pool = await getPool();
  const row = (
    await pool.query<{ challenge: string }>(
      "SELECT challenge FROM webauthn_challenges WHERE id = $1 AND kind = $2 AND expires_at > $3",
      [id, kind, new Date().toISOString()],
    )
  ).rows[0];
  await pool.query("DELETE FROM webauthn_challenges WHERE id = $1", [id]);
  return row?.challenge ?? null;
}

export async function registrationOptions(request: Request, user: { id: string; email: string; displayName: string | null }) {
  const { rpID, rpName } = relyingParty(request);
  const pool = await getPool();
  const existing = await pool.query<{ credential_id: string; transports: string | null }>(
    "SELECT credential_id, transports FROM passkeys WHERE user_id = $1",
    [user.id],
  );
  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userName: user.email,
    userID: bytesOf(user.id),
    userDisplayName: user.displayName ?? "",
    attestationType: "none",
    authenticatorSelection: { residentKey: "preferred", userVerification: "preferred" },
    excludeCredentials: existing.rows.map((row) => ({
      id: row.credential_id,
      transports: row.transports ? row.transports.split(",") : undefined,
    })),
  });
  await saveChallenge(user.id, options.challenge, "register");
  return options;
}

export async function verifyRegistration(
  request: Request,
  userId: string,
  response: RegistrationResponseJSON,
  label: string,
) {
  const { rpID, origin } = relyingParty(request);
  const expectedChallenge = await takeChallenge("register");
  if (!expectedChallenge) return { ok: false as const, error: "code_invalid", status: 400 };
  const verified = await verifyRegistrationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
  });
  if (!verified.verified) return { ok: false as const, error: "passkey_failed", status: 400 };
  const credential = verified.registrationInfo.credential;
  const pool = await getPool();
  await pool.query(
    `INSERT INTO passkeys (id, user_id, credential_id, public_key, counter, transports, label, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      crypto.randomUUID(),
      userId,
      credential.id,
      isoBase64URL.fromBuffer(credential.publicKey),
      credential.counter,
      response.response.transports?.join(",") ?? null,
      label.slice(0, 60) || "Passkey",
      new Date().toISOString(),
    ],
  );
  return { ok: true as const };
}

export async function authenticationOptions(request: Request) {
  const { rpID } = relyingParty(request);
  const options = await generateAuthenticationOptions({ rpID, userVerification: "preferred" });
  await saveChallenge(null, options.challenge, "login");
  return options;
}

export async function verifyAuthentication(request: Request, response: AuthenticationResponseJSON) {
  const { rpID, origin } = relyingParty(request);
  const expectedChallenge = await takeChallenge("login");
  if (!expectedChallenge) return { ok: false as const, error: "code_invalid", status: 400 };
  const pool = await getPool();
  const row = (
    await pool.query<StoredKey>("SELECT * FROM passkeys WHERE credential_id = $1", [response.id])
  ).rows[0];
  if (!row) return { ok: false as const, error: "passkey_failed", status: 401 };
  const verified = await verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential: {
      id: row.credential_id,
      publicKey: isoBase64URL.toBuffer(row.public_key),
      counter: Number(row.counter),
      transports: row.transports ? row.transports.split(",") : undefined,
    },
  });
  if (!verified.verified) return { ok: false as const, error: "passkey_failed", status: 401 };
  await pool.query("UPDATE passkeys SET counter = $1 WHERE id = $2", [verified.authenticationInfo.newCounter, row.id]);
  const opened = await openSessionForUser(row.user_id);
  if (!opened) return { ok: false as const, error: "session_unavailable", status: 503 };
  return { ok: true as const };
}

export async function listPasskeys(userId: string) {
  const pool = await getPool();
  const rows = await pool.query<StoredKey>(
    "SELECT id, user_id, credential_id, public_key, counter, transports, label, created_at FROM passkeys WHERE user_id = $1 ORDER BY created_at DESC",
    [userId],
  );
  return rows.rows.map((row) => ({
    id: String(row.id),
    label: row.label ? String(row.label) : "Passkey",
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  }));
}

export async function deletePasskey(userId: string, id: string) {
  const pool = await getPool();
  const result = await pool.query("DELETE FROM passkeys WHERE id = $1 AND user_id = $2", [id, userId]);
  return (result.rowCount ?? 0) > 0;
}
