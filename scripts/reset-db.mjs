import pg from "pg";

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  console.error("Set DATABASE_URL to your Neon (or other Postgres) connection string, then run this again.");
  process.exit(1);
}

const url = new URL(connectionString);
const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
url.searchParams.delete("sslmode");
url.searchParams.delete("channel_binding");

const pool = new pg.Pool({
  connectionString: url.toString(),
  ssl: local ? undefined : { rejectUnauthorized: false },
});

await pool.query("TRUNCATE TABLE confirmations, claims, events, needs");
await pool.end();
console.log("Postgres tables emptied. Restart the server with SEED_DEMO=true to load the demo scenario again.");
