import { currentAccount } from "@/lib/auth";
import { registrationOptions } from "@/lib/passkeys";
import { authJson } from "@/lib/http";

export async function POST(request: Request) {
  return authJson(async () => {
    const account = await currentAccount();
    if (!account) return { status: 401, body: { error: "signed_out" } };
    const options = await registrationOptions(request, account);
    return { body: options };
  });
}
