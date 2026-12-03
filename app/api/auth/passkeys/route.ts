import { currentAccount } from "@/lib/auth";
import { deletePasskey, listPasskeys } from "@/lib/passkeys";
import { authJson, json } from "@/lib/http";

export async function GET() {
  return authJson(async () => {
    const account = await currentAccount();
    if (!account) return { status: 401, body: { error: "signed_out" } };
    return { body: { passkeys: await listPasskeys(account.id) } };
  });
}

export async function DELETE(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const id = String((body as { id?: string }).id ?? "");
  return authJson(async () => {
    const account = await currentAccount();
    if (!account) return { status: 401, body: { error: "signed_out" } };
    const removed = await deletePasskey(account.id, id);
    if (!removed) return { status: 404, body: { error: "not_found" } };
    return { body: { ok: true } };
  });
}
