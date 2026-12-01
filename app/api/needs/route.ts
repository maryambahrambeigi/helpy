import { connection } from "next/server";
import { listNeeds } from "@/lib/db";
import { dbJson } from "@/lib/http";

export async function GET() {
  await connection();
  return dbJson(async () => ({ needs: await listNeeds() }));
}
