import type { PoolConfig } from "pg";

/** Neon (and most hosted Postgres) require TLS. Local Postgres does not. */
export function poolConfig(connectionString: string): PoolConfig {
  let ssl: PoolConfig["ssl"];
  let cleaned = connectionString;
  try {
    const url = new URL(connectionString);
    const sslMode = url.searchParams.get("sslmode");
    url.searchParams.delete("sslmode");
    url.searchParams.delete("channel_binding");
    cleaned = url.toString();
    const host = url.hostname;
    const local = host === "localhost" || host === "127.0.0.1";
    const hosted = host.endsWith(".neon.tech") || host.endsWith(".render.com");
    if (!local && sslMode !== "disable" && (hosted || sslMode === "require" || sslMode === "prefer" || sslMode === "verify-full" || sslMode === "verify-ca" || sslMode === "no-verify")) {
      ssl = { rejectUnauthorized: false };
    }
  } catch {
    ssl = { rejectUnauthorized: false };
  }
  return {
    connectionString: cleaned,
    ssl,
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 15_000,
  };
}

export function databaseUrl() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("database_not_configured");
  }
  return url;
}

export function seedDemoEnabled() {
  return process.env.SEED_DEMO === "true";
}
