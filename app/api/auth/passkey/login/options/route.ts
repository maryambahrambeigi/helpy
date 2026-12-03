import { authenticationOptions } from "@/lib/passkeys";
import { authJson } from "@/lib/http";

export async function POST(request: Request) {
  return authJson(async () => ({ body: await authenticationOptions(request) }));
}
