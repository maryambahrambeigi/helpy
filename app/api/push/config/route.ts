import { pushConfigured } from "@/lib/push";
import { json } from "@/lib/http";

export async function GET() {
  const enabled = pushConfigured();
  return json({
    enabled,
    publicKey: enabled ? process.env.VAPID_PUBLIC_KEY?.trim() : null,
  });
}
