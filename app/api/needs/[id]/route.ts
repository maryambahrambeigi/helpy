import { connection } from "next/server";
import { currentAccount } from "@/lib/auth";
import { getNeed } from "@/lib/db";
import { json } from "@/lib/http";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await context.params;
  const deviceId = request.headers.get("x-device-id") ?? "";
  try {
    const account = await currentAccount();
    const need = await getNeed(id, { deviceId, userId: account?.id ?? null, role: account?.role ?? null });
    if (!need) return json({ error: "not_found" }, 404);
    return json({ need });
  } catch (error) {
    if (error instanceof Error && error.message === "database_not_configured") {
      return json(
        { error: "database_not_configured", message: "Set DATABASE_URL to a Postgres connection string." },
        503,
      );
    }
    console.error(error);
    return json({ error: "unavailable" }, 500);
  }
}
