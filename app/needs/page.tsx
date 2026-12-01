"use client";

import Link from "next/link";
import { useState } from "react";
import { NeedCard } from "@/components/need-card";
import { useHelpy } from "@/components/helpy-context";
import { haversineKm } from "@/lib/format";
import { sortNeeds } from "@/lib/logic";
import type { SortKey } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function NeedsPage() {
  const { t, needs, loading, error } = useHelpy();
  const [sort, setSort] = useState<SortKey>("urgency");
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null);
  const [distanceNote, setDistanceNote] = useState("");
  const sorted = sortNeeds(needs, sort, origin);

  function choose(next: SortKey) {
    if (next !== "distance") {
      setSort(next);
      setDistanceNote("");
      return;
    }
    if (!navigator.geolocation) {
      setDistanceNote(t("distanceDenied"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOrigin({ lat: position.coords.latitude, lng: position.coords.longitude });
        setSort("distance");
        setDistanceNote("");
      },
      () => setDistanceNote(t("distanceDenied")),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  return (
    <div className="px-4 py-4">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">{t("availableCargo")}</h2>
          <p className="text-sm text-muted-foreground">{t("availablePageHint")}</p>
        </div>
        <Link href="/map" className="rounded-full bg-white px-3 py-2 text-sm font-bold shadow-sm">
          {t("viewMap")}
        </Link>
      </div>
      <div className="mb-3 grid grid-cols-3 gap-2" role="group" aria-label={t("sortUrgency")}>
        {(
          [
            ["urgency", "sortUrgency"],
            ["distance", "sortDistance"],
            ["least", "sortLeast"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={sort === key}
            onClick={() => choose(key)}
            className={cn(
              "h-10 rounded-full text-xs font-bold",
              sort === key ? "bg-[#1c1917] text-white" : "bg-white",
            )}
          >
            {t(label)}
          </button>
        ))}
      </div>
      {distanceNote ? <p className="mb-3 text-sm text-[#E30613]">{distanceNote}</p> : null}
      {loading && needs.length === 0 ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : null}
      {error && needs.length === 0 ? <p className="text-sm text-[#E30613]">{t("loadError")}</p> : null}
      {!loading && needs.length === 0 && !error ? <p className="text-sm text-muted-foreground">{t("nothingYet")}</p> : null}
      <ul className="space-y-2">
        {sorted.map((need, index) => (
          <li key={need.id}>
            <NeedCard
              need={need}
              index={index}
              distanceKm={origin ? haversineKm(origin.lat, origin.lng, need.lat, need.lng) : null}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
