import { currentAccount } from "@/lib/auth";
import { setUserRole } from "@/lib/governance";
import { authJson, json } from "@/lib/http";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const input = body as { email?: string; role?: string };
  return authJson(async () => {
    const account = await currentAccount();
    if (!account || account.role !== "admin") return { status: 403, body: { error: "forbidden" } };
    const result = await setUserRole(String(input.email ?? ""), String(input.role ?? ""));
    if (!result.ok) return { status: result.status, body: { error: result.error } };
    return { body: { ok: true } };
  });
}
