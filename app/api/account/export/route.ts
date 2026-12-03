import { currentAccount } from "@/lib/auth";
import { exportAccount } from "@/lib/governance";
import { authJson } from "@/lib/http";

export async function GET() {
  return authJson(async () => {
    const account = await currentAccount();
    if (!account) return { status: 401, body: { error: "signed_out" } };
    return { body: await exportAccount(account) };
  });
}
