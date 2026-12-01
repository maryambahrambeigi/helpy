import { connection } from "next/server";
import { pingDatabase } from "@/lib/db";
import { json } from "@/lib/http";

export async function GET() {
  await connection();
  try {
    await pingDatabase();
    return json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "database_not_configured") {
      return json({ ok: false, error: "database_not_configured" }, 503);
    }
    console.error(error);
    return json({ ok: false }, 503);
  }
}
