import { currentAccount } from "@/lib/auth";
import { reloadDemo } from "@/lib/governance";
import { authJson } from "@/lib/http";

export async function POST() {
  return authJson(async () => {
    const account = await currentAccount();
    if (!account || account.role !== "admin") return { status: 403, body: { error: "forbidden" } };
    await reloadDemo();
    return { body: { ok: true } };
  });
}
