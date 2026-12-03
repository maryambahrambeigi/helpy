import { currentAccount, profileFor } from "@/lib/auth";
import { authJson } from "@/lib/http";

export async function GET() {
  return authJson(async () => {
    const account = await currentAccount();
    if (!account) return { status: 401, body: { error: "signed_out" } };
    const profile = await profileFor(account);
    return { body: { account, ...profile } };
  });
}
