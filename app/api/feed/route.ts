import { connection } from "next/server";
import { listFeed } from "@/lib/db";
import { dbJson } from "@/lib/http";

export async function GET(request: Request) {
  await connection();
  const limit = Number(new URL(request.url).searchParams.get("limit") ?? "40");
  const safe = Number.isFinite(limit) ? Math.min(80, Math.max(1, Math.round(limit))) : 40;
  return dbJson(async () => ({ feed: await listFeed(safe) }));
}
