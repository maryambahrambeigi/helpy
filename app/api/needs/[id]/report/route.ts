import { currentAccount } from "@/lib/auth";
import { fileReport } from "@/lib/governance";
import { authJson, json } from "@/lib/http";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const input = body as { reason?: string; details?: string };
  return authJson(async () => {
    const account = await currentAccount();
    const result = await fileReport({
      needId: id,
      userId: account?.id ?? null,
      reason: String(input.reason ?? ""),
      details: String(input.details ?? ""),
    });
    if (!result.ok) return { status: result.status, body: { error: result.error } };
    return { body: { ok: true } };
  });
}
