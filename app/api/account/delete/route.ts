import { currentAccount, signOut } from "@/lib/auth";
import { deleteAccount } from "@/lib/governance";
import { authJson } from "@/lib/http";

export async function POST() {
  return authJson(async () => {
    const account = await currentAccount();
    if (!account) return { status: 401, body: { error: "signed_out" } };
    await deleteAccount(account);
    await signOut();
    return { body: { ok: true } };
  });
}
