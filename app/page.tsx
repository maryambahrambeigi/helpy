"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CargoIcon, LoadIcon, MessagesIcon, ReportIcon, StatusIcon, UnloadIcon } from "@/components/icons";
import { useHelpy } from "@/components/helpy-context";
import { needStatus } from "@/lib/logic";
import type { FeedItem } from "@/lib/types";

const TILES = [
  { href: "/load", label: "loadCargo", hint: "loadHint", tint: "bg-[#FFF1E0]", Icon: LoadIcon },
  { href: "/unload", label: "unloadCargo", hint: "unloadHint", tint: "bg-[#E5F8EE]", Icon: UnloadIcon },
  { href: "/report", label: "cargoReport", hint: "reportHint", tint: "bg-[#E7F0FF]", Icon: ReportIcon },
  { href: "/needs", label: "availableCargo", hint: "availableHint", tint: "bg-[#E5F7F4]", Icon: CargoIcon },
  { href: "/messages", label: "messages", hint: "messagesHint", tint: "bg-[#F6E9FF]", Icon: MessagesIcon },
  { href: "/status", label: "statusReport", hint: "statusHint", tint: "bg-[#FFF6D8]", Icon: StatusIcon },
] as const;

export default function HomePage() {
  const { t, tf, fmt, needs, loading, lang } = useHelpy();
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const forgotten = needs.filter((need) => need.quantityDelivered === 0 && needStatus(need) !== "fulfilled").length;
  const open = needs.filter((need) => needStatus(need) !== "fulfilled").length;
  const critical = needs.filter(
    (need) => needStatus(need) !== "fulfilled" && (need.isSos || need.urgency === "critical"),
  ).length;

  useEffect(() => {
    let stop = false;
    const load = async () => {
      try {
        const response = await fetch("/api/feed?limit=3", { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as { feed: FeedItem[] };
        if (!stop) setFeed(data.feed);
      } catch {
        // The home grid still works if the feed cannot be reached.
      }
    };
    void load();
    const timer = window.setInterval(load, 5000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div className="space-y-4 px-4 py-4">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">{t("driverPanel")}</p>
      <Link href="/status" className="block rounded-3xl border border-black/5 bg-white p-4 shadow-sm">
        <p className="text-lg font-extrabold leading-tight">{tf("forgottenStat", { n: fmt(forgotten) })}</p>
        <p className="mt-1 text-sm text-muted-foreground">{tf("openStat", { open: fmt(open), critical: fmt(critical) })}</p>
      </Link>
      {loading && needs.length === 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {TILES.map((tile) => (
            <div key={tile.href} className="h-40 animate-pulse rounded-3xl bg-white" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {TILES.map((tile) => (
            <Link
              key={tile.href}
              href={tile.href}
              className={`flex min-h-40 flex-col items-center justify-center rounded-3xl px-3 py-4 text-center shadow-[0_8px_20px_rgba(40,20,10,0.05)] active:scale-[0.98] ${tile.tint}`}
            >
              <tile.Icon />
              <span className="mt-1 text-[15px] font-extrabold leading-tight">{t(tile.label)}</span>
              <span className="mt-1 text-xs leading-snug text-[#57534e]">{t(tile.hint)}</span>
            </Link>
          ))}
        </div>
      )}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-extrabold">{t("latest")}</h2>
          <Link href="/messages" className="text-sm font-bold text-primary">
            {t("messages")}
          </Link>
        </div>
        {feed.length === 0 ? <p className="text-sm text-muted-foreground">{t("noMessages")}</p> : null}
        <ul className="space-y-2">
          {feed.map((item) => (
            <li key={item.id}>
              <Link href={item.needId ? `/needs/${item.needId}` : "/messages"} className="block rounded-2xl bg-white px-3 py-3 text-sm leading-snug">
                {lang === "fa" ? item.messageFa : item.messageEn}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
