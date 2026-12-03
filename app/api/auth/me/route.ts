import { currentAccount } from "@/lib/auth";
import { authJson } from "@/lib/http";
import { sessionSecret } from "@/lib/session-secret";

export async function GET() {
  return authJson(async () => {
    const account = await currentAccount();
    return { body: { account, authEnabled: Boolean(sessionSecret()) } };
  });
}
