"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useHelpy } from "@/components/helpy-context";
import { ITALY_CENTER } from "@/lib/geo";
import { placeLabel, QUICK_PLACES, describePoint, type Place } from "@/lib/places";
import { cn } from "@/lib/utils";

const MapPicker = dynamic(() => import("@/components/map-picker"), {
  ssr: false,
  loading: () => <div className="h-[220px] rounded-2xl bg-[#e7e0d6]" />,
});

export type LocationValue = { lat: number; lng: number; placeEn: string; placeIt: string; placeFa: string };

export function LocationField({
  value,
  onChange,
}: {
  value: LocationValue | null;
  onChange: (value: LocationValue) => void;
}) {
  const { t, lang } = useHelpy();
  const [geoError, setGeoError] = useState(false);
  const center = value ?? { lat: ITALY_CENTER.lat, lng: ITALY_CENTER.lng };

  function choose(place: Place) {
    setGeoError(false);
    onChange({ lat: place.lat, lng: place.lng, placeEn: place.en, placeIt: place.it, placeFa: place.fa });
  }

  function locate() {
    setGeoError(false);
    if (!navigator.geolocation) {
      setGeoError(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        onChange({ lat, lng, ...describePoint(lat, lng) });
      },
      () => setGeoError(true),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    );
  }

  const label = value ? placeLabel({ en: value.placeEn, it: value.placeIt, fa: value.placeFa }, lang) : null;

  return (
    <div className="space-y-3">
      <Button type="button" variant="outline" className="h-12 w-full bg-white text-base font-semibold" onClick={locate}>
        {t("useMyLocation")}
      </Button>
      {geoError ? <p className="text-sm text-[#E30613]">{t("geoFailed")}</p> : null}
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("villages")}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {QUICK_PLACES.map((place) => {
            const active = value?.placeEn === place.en && Math.abs(value.lat - place.lat) < 0.0001;
            return (
              <button
                key={place.id}
                type="button"
                aria-pressed={active}
                onClick={() => choose(place)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-2 text-sm font-semibold",
                  active ? "border-primary bg-primary text-white" : "border-black/10 bg-white",
                )}
              >
                {placeLabel(place, lang)}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("tapMap")}</p>
        <MapPicker
          lat={center.lat}
          lng={center.lng}
          selected={Boolean(value)}
          onPick={(lat, lng) => onChange({ lat, lng, ...describePoint(lat, lng) })}
        />
      </div>
      {label ? <p className="text-sm font-bold">{label}</p> : null}
    </div>
  );
}
