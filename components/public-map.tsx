"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Suspense, useCallback, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Fraction, UrgencyBadge } from "@/components/need-card";
import { useHelpy } from "@/components/helpy-context";
import { remainingOf } from "@/lib/logic";
import { needTitle } from "@/lib/messages";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MapView = dynamic(() => import("@/components/map-view"), {
  ssr: false,
  loading: () => <div className="h-full bg-[#e4ddd2]" />,
});

function MapScreen() {
  const { t, tf, fmt, needs, lang } = useHelpy();
  const focusId = useSearchParams().get("need");
  const [picked, setPicked] = useState<string | null | undefined>(undefined);
  const selectedId = picked === undefined ? focusId : picked;
  const onSelect = useCallback((id: string) => setPicked(id), []);

  const selected = needs.find((need) => need.id === selectedId) ?? null;
  const canClaim = selected ? !selected.pending && remainingOf(selected) > 0 : false;

  return (
    <div className="relative h-full">
      <MapView needs={needs} selectedId={selectedId} onSelect={onSelect} focusId={focusId} />
      <div className="absolute start-3 top-24 z-[500] flex overflow-hidden rounded-full bg-white text-sm font-bold shadow">
        <span className="bg-primary px-3 py-2 text-primary-foreground">{t("viewMap")}</span>
        <Link href="/needs" className="px-3 py-2">
          {t("viewList")}
        </Link>
      </div>
      {selected ? (
        <div className="absolute inset-x-0 bottom-0 z-[500] rounded-t-3xl bg-white p-4 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]">
          <div className="mb-2 flex items-start justify-between gap-2">
            <div>
              <UrgencyBadge urgency={selected.urgency} sos={selected.isSos} />
              {selected.isDemo ? <span className="ms-2 text-[11px] font-bold uppercase">{t("demo")}</span> : null}
              <h2 className="mt-1 text-base font-extrabold leading-snug">{needTitle(selected, lang)}</h2>
            </div>
            <button type="button" className="text-sm font-bold" onClick={() => setPicked(null)} aria-label={t("close")}>
              ×
            </button>
          </div>
          <Fraction delivered={selected.quantityDelivered} needed={selected.quantityNeeded} className="text-lg" />
          {selected.peopleCount ? <p className="mt-1 text-sm">{tf("peopleLine", { n: fmt(selected.peopleCount) })}</p> : null}
          <div className="mt-3 flex gap-2">
            <Link
              href={selected.pending ? `/needs/local-${selected.clientId}` : `/needs/${selected.id}`}
              className={cn(buttonVariants(), "h-11 flex-1")}
            >
              {t("details")}
            </Link>
            {canClaim ? (
              <Link href={`/needs/${selected.id}#claim`} className={cn(buttonVariants({ variant: "outline" }), "h-11 flex-1 bg-white")}>
                {t("imBringing")}
              </Link>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="absolute inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[500] flex gap-2">
          <Link
            href="/report"
            className="flex h-14 flex-1 items-center justify-center rounded-full bg-primary px-4 text-base font-extrabold text-primary-foreground shadow-[0_10px_24px_rgba(159,18,57,0.35)]"
          >
            {t("requestHelp")}
          </Link>
          <Link
            href="/sos"
            className="flex h-14 min-w-20 items-center justify-center rounded-full bg-[#1c1917] px-4 text-base font-extrabold text-white shadow-lg"
          >
            {t("sos")}
          </Link>
        </div>
      )}
    </div>
  );
}

export function PublicMap() {
  return (
    <Suspense fallback={<div className="h-full bg-[#e4ddd2]" />}>
      <MapScreen />
    </Suspense>
  );
}
