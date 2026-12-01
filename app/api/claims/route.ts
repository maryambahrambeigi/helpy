import { connection } from "next/server";
import { listDeviceClaims } from "@/lib/db";
import { dbJson } from "@/lib/http";

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const deviceId = request.headers.get("x-device-id") || url.searchParams.get("device") || "";
  return dbJson(async () => ({ claims: await listDeviceClaims(deviceId) }));
}
