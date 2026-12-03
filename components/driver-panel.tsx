"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CargoIcon, LoadIcon, MessagesIcon, ReportIcon, StatusIcon, UnloadIcon } from "@/components/icons";
import { useHelpy } from "@/components/helpy-context";
import { Button, buttonVariants } from "@/components/ui/button";
import { needStatus } from "@/lib/logic";
import type { FeedItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const TILES = [
  { href: "/load", label: "loadCargo", hint: "loadHint", tint: "bg-[#FFF1E0]", Icon: LoadIcon },
  { href: "/unload", label: "unloadCargo", hint: "unloadHint", tint: "bg-[#E5F8EE]", Icon: UnloadIcon },
  { href: "/report", label: "cargoReport", hint: "reportHint", tint: "bg-[#E7F0FF]", Icon: ReportIcon },
  { href: "/needs", label: "availableCargo", hint: "availableHint", tint: "bg-[#E5F7F4]", Icon: CargoIcon },
  { href: "/messages", label: "messages", hint: "messagesHint", tint: "bg-[#F6E9FF]", Icon: MessagesIcon },
  { href: "/status", label: "statusReport", hint: "statusHint", tint: "bg-[#FFF6D8]", Icon: StatusIcon },
] as const;

export function AccountCard() {
  const { t, account, setMenuOpen, signOut } = useHelpy();
  if (!account) {
    return (
      <div className="rounded-2xl bg-white p-3">
        <p className="text-sm leading-relaxed">{t("accountOptional")}</p>
        <Link href="/account" onClick={() => setMenuOpen(false)} className={cn(buttonVariants(), "mt-3 h-11 w-full text-base font-bold")}>
          {t("signIn")}
        </Link>
      </div>
    );
  }
  return (
    <div className="rounded-2xl bg-white p-3">
      <p className="text-base font-extrabold">{account.displayName ?? t("signedIn")}</p>
      <p dir="ltr" className="text-xs text-muted-foreground">
        {account.email}
      </p>
      <p className="mt-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("helperCode")}</p>
      <p dir="ltr" className="font-mono text-lg font-bold tracking-wide">
        {account.helperCode}
      </p>
      <div className="mt-3 flex gap-2">
        <Link
          href="/profile"
          onClick={() => setMenuOpen(false)}
          className={cn(buttonVariants({ variant: "outline" }), "h-10 flex-1 bg-white")}
        >
          {t("yourProfile")}
        </Link>
        <Button type="button" variant="ghost" className="h-10" onClick={() => void signOut()}>
          {t("signOut")}
        </Button>
      </div>
    </div>
  );
}

export function DriverPanel() {
  const { t, tf, fmt, needs, lang, setMenuOpen, menuOpen } = useHelpy();
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const forgotten = needs.filter((need) => need.quantityDelivered === 0 && needStatus(need) !== "fulfilled").length;
  const open = needs.filter((need) => needStatus(need) !== "fulfilled").length;
  const critical = needs.filter(
    (need) => needStatus(need) !== "fulfilled" && (need.isSos || need.urgency === "critical"),
  ).length;

  useEffect(() => {
    if (!menuOpen) return;
    let stop = false;
    const load = async () => {
      try {
        const response = await fetch("/api/feed?limit=3", { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as { feed: FeedItem[] };
        if (!stop) setFeed(data.feed);
      } catch {
        // The panel still opens if the feed cannot be reached.
      }
    };
    void load();
    return () => {
      stop = true;
    };
  }, [menuOpen]);

  return (
    <div className="space-y-3 px-3">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">{t("driverPanel")}</p>
      <Link href="/status" onClick={() => setMenuOpen(false)} className="block rounded-2xl border border-black/5 bg-white p-3 shadow-sm">
        <p className="text-sm font-extrabold leading-tight">{tf("forgottenStat", { n: fmt(forgotten) })}</p>
        <p className="mt-1 text-xs text-muted-foreground">{tf("openStat", { open: fmt(open), critical: fmt(critical) })}</p>
      </Link>
      <div className="grid grid-cols-2 gap-2">
        {TILES.map((tile) => (
          <Link
            key={tile.href}
            href={tile.href}
            onClick={() => setMenuOpen(false)}
            className={`flex min-h-28 flex-col items-center justify-center rounded-2xl px-2 py-3 text-center ${tile.tint}`}
          >
            <span className="grid h-12 place-items-center overflow-hidden">
              <span className="scale-[0.62]">{<tile.Icon />}</span>
            </span>
            <span className="text-[13px] font-extrabold leading-tight">{t(tile.label)}</span>
            <span className="mt-0.5 text-[11px] leading-snug text-[#57534e]">{t(tile.hint)}</span>
          </Link>
        ))}
      </div>
      <section>
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-sm font-extrabold">{t("latest")}</h2>
          <Link href="/messages" onClick={() => setMenuOpen(false)} className="text-xs font-bold text-primary">
            {t("messages")}
          </Link>
        </div>
        {feed.length === 0 ? <p className="text-xs text-muted-foreground">{t("noMessages")}</p> : null}
        <ul className="space-y-1">
          {feed.map((item) => (
            <li key={item.id}>
              <Link
                href={item.needId ? `/needs/${item.needId}` : "/messages"}
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl bg-white px-3 py-2 text-xs leading-snug"
              >
                {lang === "fa" ? item.messageFa : lang === "it" ? item.messageIt : item.messageEn}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
