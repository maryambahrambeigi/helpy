import { currentAccount } from "@/lib/auth";
import { isStaff, moderate, moderationQueue } from "@/lib/governance";
import { authJson, json } from "@/lib/http";

export async function GET() {
  return authJson(async () => {
    const account = await currentAccount();
    if (!isStaff(account)) return { status: 403, body: { error: "forbidden" } };
    return { body: await moderationQueue() };
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const input = body as { reportId?: string; action?: string; statement?: string; userId?: string };
  return authJson(async () => {
    const account = await currentAccount();
    if (!account || !isStaff(account)) return { status: 403, body: { error: "forbidden" } };
    const result = await moderate(account, {
      reportId: input.reportId,
      action: String(input.action ?? ""),
      statement: String(input.statement ?? ""),
      userId: input.userId,
    });
    if (!result.ok) return { status: result.status, body: { error: result.error } };
    return { body: { ok: true } };
  });
}
