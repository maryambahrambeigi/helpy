import { connection } from "next/server";
import { listHubs } from "@/lib/db";
import { dbJson } from "@/lib/http";

export async function GET() {
  await connection();
  return dbJson(async () => ({ hubs: await listHubs() }));
}
