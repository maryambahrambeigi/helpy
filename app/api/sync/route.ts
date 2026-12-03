import { currentAccount } from "@/lib/auth";
import { applySync } from "@/lib/db";
import { dbJson, json } from "@/lib/http";
import type { SyncOp } from "@/lib/types";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const ops = (body as { ops?: unknown }).ops;
  if (!Array.isArray(ops) || ops.length === 0 || ops.length > 30) return json({ error: "invalid" }, 400);
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = (forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown").slice(0, 64);
  return dbJson(async () => {
    const account = await currentAccount();
    return {
      results: await applySync(
        ops as SyncOp[],
        account ? { userId: account.id, restricted: account.restricted } : null,
        ip,
      ),
    };
  });
}
