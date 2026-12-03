import { signOut } from "@/lib/auth";
import { authJson } from "@/lib/http";

export async function POST() {
  return authJson(async () => {
    await signOut();
    return { body: { ok: true } };
  });
}
