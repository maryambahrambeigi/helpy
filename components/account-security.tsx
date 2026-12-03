"use client";

import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useHelpy } from "@/components/helpy-context";

type PasskeyRow = { id: string; label: string; createdAt: string };

function iosNeedsHomeScreen() {
  if (typeof navigator === "undefined") return false;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

function keyBytes(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes;
}

export function AccountSecurity({ part = "all" }: { part?: "all" | "push" }) {
  const { t, lang } = useHelpy();
  const [passkeys, setPasskeys] = useState<PasskeyRow[]>([]);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [radius, setRadius] = useState(40);
  const [pushOn, setPushOn] = useState(false);

  async function loadKeys() {
    const response = await fetch("/api/auth/passkeys", { cache: "no-store" });
    if (!response.ok) return;
    const data = (await response.json()) as { passkeys: PasskeyRow[] };
    setPasskeys(data.passkeys);
  }

  useEffect(() => {
    void loadKeys();
    void fetch("/api/push/config", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { enabled?: boolean; publicKey?: string | null }) => {
        setPushEnabled(Boolean(data.enabled));
        setPublicKey(data.publicKey ?? null);
      })
      .catch(() => setPushEnabled(false));
  }, []);

  async function addPasskey() {
    try {
      const optionsResponse = await fetch("/api/auth/passkey/register/options", { method: "POST" });
      if (!optionsResponse.ok) throw new Error("passkey");
      const optionsJSON = await optionsResponse.json();
      const response = await startRegistration({ optionsJSON });
      const verify = await fetch("/api/auth/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response, label: t("passkey") }),
      });
      if (!verify.ok) throw new Error("passkey");
      toast.success(t("passkeyAdded"));
      await loadKeys();
    } catch {
      toast.error(t("passkeyFailed"));
    }
  }

  async function remove(id: string) {
    await fetch("/api/auth/passkeys", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await loadKeys();
  }

  async function enablePush() {
    if (!publicKey || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      toast.error(t("notifyUnavailable"));
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return;
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(publicKey),
    });
    const json = subscription.toJSON();
    let lat: number | null = null;
    let lng: number | null = null;
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 8000 }),
      );
      lat = position.coords.latitude;
      lng = position.coords.longitude;
    } catch {
      lat = null;
      lng = null;
    }
    const saved = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint: json.endpoint, keys: json.keys, lat, lng, radiusKm: radius, lang }),
    });
    if (!saved.ok) {
      toast.error(t("notifyUnavailable"));
      return;
    }
    setPushOn(true);
    toast.success(t("notifyOff"));
  }

  async function disablePush() {
    const registration = await navigator.serviceWorker?.getRegistration();
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      await fetch("/api/push/subscribe", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      });
      await subscription.unsubscribe();
    }
    setPushOn(false);
  }

  return (
    <div className="space-y-4">
      {part === "push" ? null : (
      <section className="space-y-3 rounded-3xl bg-card p-4">
        <h3 className="font-extrabold">{t("passkey")}</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{t("passkeyHint")}</p>
        {passkeys.length === 0 ? <p className="text-sm">{t("passkeyNone")}</p> : null}
        <ul className="space-y-2">
          {passkeys.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-2 text-sm">
              <span>{item.label}</span>
              <Button type="button" variant="outline" className="h-9" onClick={() => void remove(item.id)}>
                {t("removePasskey")}
              </Button>
            </li>
          ))}
        </ul>
        <Button type="button" className="h-11 w-full" onClick={() => void addPasskey()}>
          {t("addPasskey")}
        </Button>
      </section>
      )}
      <section id={part === "all" ? "notifications" : undefined} className="space-y-3 rounded-3xl bg-card p-4">
        <h3 className="font-extrabold">{t("notifications")}</h3>
        {pushEnabled ? (
          <>
            <p className="text-sm leading-relaxed text-muted-foreground">{t("notifyHint")}</p>
            <p className="text-sm leading-relaxed">{t("notifyIos")}</p>
            <label className="block text-sm font-bold" htmlFor={`radius-${part}`}>
              {t("notifyRadius")}
              <input
                id={`radius-${part}`}
                type="number"
                min={5}
                max={200}
                value={radius}
                onChange={(event) => setRadius(Number(event.target.value))}
                className="mt-2 h-11 w-full rounded-xl border bg-background px-3 font-normal"
              />
            </label>
            <Button type="button" className="h-11 w-full" onClick={() => void (pushOn ? disablePush() : enablePush())}>
              {pushOn ? t("notifyOff") : t("notifyOn")}
            </Button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{t("notifyUnavailable")}</p>
        )}
      </section>
    </div>
  );
}

export async function signInWithPasskey() {
  const optionsResponse = await fetch("/api/auth/passkey/login/options", { method: "POST" });
  if (!optionsResponse.ok) throw new Error("passkey");
  const optionsJSON = await optionsResponse.json();
  const response = await startAuthentication({ optionsJSON });
  const verify = await fetch("/api/auth/passkey/login/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ response }),
  });
  if (!verify.ok) throw new Error("passkey");
}
