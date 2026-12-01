"use client";

import Link from "next/link";
import { useHelpy } from "@/components/helpy-context";
import { urgencyColor } from "@/lib/format";
import { needStatus } from "@/lib/logic";
import { placeName } from "@/lib/messages";
import { CATEGORIES, type Category } from "@/lib/types";

export default function StatusPage() {
  const { t, fmt, lang, needs } = useHelpy();
  const open = needs.filter((need) => needStatus(need) !== "fulfilled");
  const critical = open.filter((need) => need.isSos || need.urgency === "critical").length;
  const onTheWay = needs.reduce((sum, need) => sum + need.quantityClaimed, 0);
  const delivered = needs.reduce((sum, need) => sum + need.quantityDelivered, 0);
  const needed = needs.reduce((sum, need) => sum + need.quantityNeeded, 0);
  const coverage = needed === 0 ? 0 : Math.round((delivered / needed) * 100);
  const forgotten = needs
    .filter((need) => need.quantityDelivered === 0 && needStatus(need) !== "fulfilled")
    .sort((a, b) => Number(b.isSos) - Number(a.isSos));

  const byCategory = CATEGORIES.map((category) => {
    const rows = needs.filter((need) => need.category === category);
    const needSum = rows.reduce((sum, need) => sum + need.quantityNeeded, 0);
    const got = rows.reduce((sum, need) => sum + need.quantityDelivered, 0);
    return { category, pct: needSum === 0 ? 0 : Math.round((got / needSum) * 100), count: rows.length };
  }).filter((row) => row.count > 0);

  const villages = new Map<string, { name: string; delivered: number; needed: number; id: string }>();
  needs.forEach((need) => {
    const key = `${need.placeEn}|${need.lat.toFixed(3)}`;
    const current = villages.get(key) ?? { name: placeName(need, lang), delivered: 0, needed: 0, id: need.id };
    current.delivered += need.quantityDelivered;
    current.needed += need.quantityNeeded;
    villages.set(key, current);
  });
  const villageRows = [...villages.values()].sort((a, b) => {
    const ratio = (row: { delivered: number; needed: number }) => (row.needed === 0 ? 1 : row.delivered / row.needed);
    return ratio(a) - ratio(b);
  });

  return (
    <div className="space-y-4 px-4 py-4">
      <div>
        <h2 className="text-xl font-extrabold">{t("statusReport")}</h2>
        <p className="text-sm text-muted-foreground">{t("statusPageHint")}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Stat label={t("statusOpen")} value={fmt(open.length)} />
        <Stat label={t("statusCritical")} value={fmt(critical)} tone="text-[#E30613]" />
        <Stat label={t("statusOnTheWay")} value={fmt(onTheWay)} />
        <Stat label={t("statusCoverage")} value={`${fmt(coverage)}%`} />
      </div>
      <p className="text-sm leading-relaxed">{t("fairLine")}</p>
      <section>
        <h3 className="mb-2 font-extrabold">{t("forgottenTitle")}</h3>
        {forgotten.length === 0 ? <p className="text-sm text-muted-foreground">{t("nothingYet")}</p> : null}
        <ul className="space-y-2">
          {forgotten.map((need) => (
            <li key={need.id}>
              <Link href={`/needs/${need.id}`} className="flex items-center justify-between rounded-2xl bg-white px-3 py-3">
                <span>
                  <span className="block font-bold">{placeName(need, lang)}</span>
                  <span className="text-xs text-muted-foreground">{t(need.category)}</span>
                </span>
                <span className="text-xs font-bold text-[#E30613]">{t("nothingArrived")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="mb-2 font-extrabold">{t("byCategory")}</h3>
        <ul className="space-y-2">
          {byCategory.map((row) => (
            <li key={row.category}>
              <div className="mb-1 flex justify-between text-sm font-semibold">
                <span>{t(row.category as Category)}</span>
                <span dir="ltr">{fmt(row.pct)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#efe8df]">
                <div className="h-full" style={{ width: `${row.pct}%`, background: urgencyColor(row.pct > 70 ? "low" : "high") }} />
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="mb-2 font-extrabold">{t("byVillage")}</h3>
        <ul className="space-y-2">
          {villageRows.map((row) => {
            const pct = row.needed === 0 ? 0 : Math.round((row.delivered / row.needed) * 100);
            return (
              <li key={row.name} className="rounded-2xl bg-white px-3 py-3">
                <div className="flex justify-between text-sm font-bold">
                  <span>{row.name}</span>
                  <span dir="ltr">{fmt(pct)}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#efe8df]">
                  <div className="h-full bg-[#F5820B]" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-2xl bg-white p-3">
      <p className={`text-2xl font-extrabold ${tone ?? ""}`}>{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
