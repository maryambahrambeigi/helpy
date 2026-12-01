"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useHelpy } from "@/components/helpy-context";
import { placeName, unitLabel } from "@/lib/messages";
import type { Category, Unit } from "@/lib/types";

type MyClaim = {
  id: string;
  needId: string;
  quantity: number;
  placeEn: string;
  placeFa: string;
  unit: Unit;
  category: Category;
};

export default function UnloadPage() {
  const { t, fmt, lang, deviceId } = useHelpy();
  const [claims, setClaims] = useState<MyClaim[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let stop = false;
    const load = async () => {
      try {
        const response = await fetch("/api/claims", {
          cache: "no-store",
          headers: { "x-device-id": deviceId() },
        });
        if (!response.ok) throw new Error("bad");
        const data = (await response.json()) as { claims: MyClaim[] };
        if (!stop) setClaims(data.claims);
      } catch {
        if (!stop) setClaims([]);
      } finally {
        if (!stop) setLoading(false);
      }
    };
    void load();
    const timer = window.setInterval(load, 4000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [deviceId]);

  return (
    <div className="px-4 py-4">
      <h2 className="text-xl font-extrabold">{t("unloadCargo")}</h2>
      <p className="mb-3 text-sm text-muted-foreground">{t("unloadHintPage")}</p>
      {loading ? <p className="text-sm">{t("loading")}</p> : null}
      {!loading && claims.length === 0 ? (
        <div className="rounded-3xl bg-white p-5">
          <p className="font-bold">{t("nothingOnTruck")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("myClaimsEmptyHint")}</p>
          <Link href="/load" className="mt-4 inline-flex font-bold text-primary">
            {t("goLoad")}
          </Link>
        </div>
      ) : null}
      <ul className="space-y-2">
        {claims.map((claim) => (
          <li key={claim.id}>
            <Link href={`/needs/${claim.needId}`} className="block rounded-2xl bg-white px-4 py-3">
              <p className="font-bold">{placeName(claim, lang)}</p>
              <p className="text-sm">
                <span dir="ltr">{fmt(claim.quantity)}</span> {unitLabel(claim.unit, claim.quantity, lang)}
              </p>
              <p className="mt-1 text-sm font-bold text-primary">{t("markDelivered")}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
