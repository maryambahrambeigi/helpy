"use client";

import Link from "next/link";
import { FillPin } from "@/components/fill-pin";
import { TruckIcon } from "@/components/icons";
import { useHelpy } from "@/components/helpy-context";
import { formatDistance } from "@/lib/format";
import { needStatus } from "@/lib/logic";
import { needTitle, unitLabel } from "@/lib/messages";
import type { Need } from "@/lib/types";
import { cn } from "@/lib/utils";

export function UrgencyBadge({
  urgency,
  sos = false,
}: {
  urgency: Need["urgency"];
  sos?: boolean;
}) {
  const { t } = useHelpy();
  const tone = sos
    ? "bg-[#E30613] text-white"
    : urgency === "critical"
      ? "bg-[#E30613] text-white"
      : urgency === "high"
        ? "bg-[#F5820B] text-white"
        : urgency === "medium"
          ? "bg-[#F5C518] text-[#1c1917]"
          : "bg-[#E7E5E4] text-[#1c1917]";
  return (
    <span className={cn("inline-flex h-6 items-center rounded-full px-2 text-[11px] font-bold", tone)}>
      {sos ? t("sosBadge") : t(urgency)}
    </span>
  );
}

export function Fraction({
  delivered,
  needed,
  className,
}: {
  delivered: number;
  needed: number;
  className?: string;
}) {
  const { fmt } = useHelpy();
  return (
    <span dir="ltr" className={cn("font-extrabold tabular-nums", className)}>
      {fmt(delivered)}/{fmt(needed)}
    </span>
  );
}

export function NeedCard({
  need,
  index,
  distanceKm,
}: {
  need: Need;
  index: number;
  distanceKm?: number | null;
}) {
  const { t, tf, lang, fmt } = useHelpy();
  const pinLabel = need.isSos ? "SOS" : `${fmt(need.quantityDelivered)}/${fmt(need.quantityNeeded)}`;
  const title = needTitle(need, lang);
  const status = needStatus(need);
  return (
    <Link
      href={need.pending ? `/needs/local-${need.clientId}` : `/needs/${need.id}`}
      className="flex items-center gap-2.5 rounded-2xl border border-black/5 bg-white px-3 py-3 shadow-[0_6px_16px_rgba(40,20,10,0.04)] active:scale-[0.99]"
    >
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#1c1917] text-xs font-bold text-white">
        {fmt(index + 1)}
      </span>
      <TruckIcon urgency={need.urgency} sos={need.isSos} />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[15px] font-bold leading-snug">{title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-1.5">
          <UrgencyBadge urgency={need.urgency} sos={need.isSos} />
          {need.isDemo ? (
            <span className="inline-flex h-6 items-center rounded-full bg-[#1c1917] px-2 text-[11px] font-bold text-white">
              {t("demo")}
            </span>
          ) : null}
          {need.pending ? (
            <span className="inline-flex h-6 items-center rounded-full bg-[#F5C518] px-2 text-[11px] font-bold">
              {t("waitingToSend")}
            </span>
          ) : null}
          {status === "fulfilled" ? (
            <span className="text-[11px] font-semibold text-emerald-700">{t("covered")}</span>
          ) : need.quantityDelivered === 0 ? (
            <span className="text-[11px] font-semibold text-[#E30613]">{t("nothingArrived")}</span>
          ) : null}
          {distanceKm != null ? (
            <span className="text-[11px] text-muted-foreground">{formatDistance(distanceKm, lang)}</span>
          ) : null}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-center">
        <FillPin
          delivered={need.quantityDelivered}
          needed={need.quantityNeeded}
          urgency={need.urgency}
          sos={need.isSos}
          label={pinLabel}
          className="scale-[0.72] origin-center"
        />
        <span className="sr-only">
          {tf("fractionAria", {
            delivered: fmt(need.quantityDelivered),
            needed: fmt(need.quantityNeeded),
          })}
          {need.quantityClaimed > 0
            ? ` ${tf("onTheWayLine", { n: fmt(need.quantityClaimed), unit: unitLabel(need.unit, need.quantityClaimed, lang) })}`
            : ""}
        </span>
      </span>
    </Link>
  );
}
