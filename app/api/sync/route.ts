import { currentAccount } from "@/lib/auth";
import { applySync } from "@/lib/db";
import { dbJson, json } from "@/lib/http";
import { notifyRequester, notifyUrgentNeed } from "@/lib/push";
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
    const typed = ops as SyncOp[];
    const results = await applySync(typed, account ? { userId: account.id, restricted: account.restricted } : null, ip);
    await Promise.all(
      results.map(async (result, index) => {
        if (!result.ok || !result.needId) return;
        const op = typed[index];
        if (!op) return;
        if (op.type === "create" && (op.isSos || op.urgency === "critical" || op.urgency === "high")) {
          await notifyUrgentNeed(result.needId);
        }
        if (op.type === "claim" || op.type === "deliver") await notifyRequester(result.needId, op.type);
      }),
    );
    return { results };
  });
}
