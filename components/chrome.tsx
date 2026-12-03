"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useTheme } from "next-themes";
import { Plus, Search, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AccountSecurity } from "@/components/account-security";
import { AccountCard, DriverPanel } from "@/components/driver-panel";
import { useHelpy } from "@/components/helpy-context";
import { needTitle, placeName } from "@/lib/messages";
import { urgencyRank } from "@/lib/logic";
import { cn } from "@/lib/utils";

export function DemoBanner() {
  const { t, needs } = useHelpy();
  if (!needs.some((need) => need.isDemo)) return null;
  return <p className="shrink-0 bg-[#1c1917] px-3 py-1.5 text-center text-[11px] leading-snug text-[#f6f3ee]">{t("demoBanner")}</p>;
}

export function StatusBanners() {
  const { t, tf, fmt, offline, stale, queueCount, flush } = useHelpy();
  if (!offline && queueCount === 0) return null;
  return (
    <div className="shrink-0">
      {offline ? (
        <p className="bg-[#F5C518] px-3 py-1.5 text-center text-xs font-medium text-[#1c1917]">
          {stale ? t("staleCache") : t("offlineBanner")}
        </p>
      ) : null}
      {queueCount > 0 ? (
        <p className="flex items-center justify-center gap-3 bg-[#fff4d6] px-3 py-1.5 text-center text-xs">
          <span>{tf("queueBanner", { n: fmt(queueCount) })}</span>
          <button type="button" className="font-bold underline" onClick={() => void flush()}>
            {t("retry")}
          </button>
        </p>
      ) : null}
    </div>
  );
}

export function SafetyBanner() {
  const { t } = useHelpy();
  return (
    <p className="shrink-0 bg-[#7f1d1d] px-3 py-1.5 text-center text-xs font-semibold text-white">
      {t("safetyBanner")}{" "}
      <a className="underline" href="tel:112">
        {t("safetyAction")}
      </a>
    </p>
  );
}

export function Header() {
  const { t, setMenuOpen, menuOpen, searchOpen, setSearchOpen } = useHelpy();
  return (
    <header
      className="z-30 grid h-14 shrink-0 grid-cols-[44px_1fr_44px] items-center bg-primary px-1 text-primary-foreground pt-[env(safe-area-inset-top)]"
      style={{ viewTransitionName: "site-header" }}
    >
      <button
        type="button"
        className="grid size-11 place-items-center rounded-full active:bg-white/15"
        aria-label={t("search")}
        aria-expanded={searchOpen}
        onClick={() => {
          setMenuOpen(false);
          setSearchOpen(!searchOpen);
        }}
      >
        {searchOpen ? <X /> : <Search />}
      </button>
      <Link href="/" className="text-center text-[22px] font-extrabold tracking-[0.18em]" onClick={() => { setSearchOpen(false); setMenuOpen(false); }}>
        <span dir="ltr">HELPY</span>
      </Link>
      <button
        type="button"
        className="grid size-11 place-items-center rounded-full active:bg-white/15"
        aria-label={t("accountMenu")}
        aria-expanded={menuOpen}
        onClick={() => {
          setSearchOpen(false);
          setMenuOpen(!menuOpen);
        }}
      >
        <UserRound />
      </button>
    </header>
  );
}

export function SearchPanel() {
  const { t, lang, needs, searchOpen, setSearchOpen } = useHelpy();
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const ranked = [...needs].sort((a, b) => urgencyRank(a) - urgencyRank(b));
    if (!q) return ranked.slice(0, 6);
    return ranked
      .filter((need) => {
        const blob = `${need.placeEn} ${need.placeFa} ${need.noteEn} ${need.noteFa} ${need.category} ${need.unit}`.toLowerCase();
        return blob.includes(q);
      })
      .slice(0, 12);
  }, [needs, query]);

  if (!searchOpen) return null;
  return (
    <div className="absolute inset-x-0 bottom-0 top-14 z-40 flex flex-col bg-[#f6f3ee]">
      <div className="px-4 pt-3">
        <Input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("search")}
          className="h-11 bg-white text-base"
        />
        <p className="mt-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          {query.trim() ? t("search") : t("urgentNow")}
        </p>
      </div>
      <ul className="mt-2 flex-1 overflow-y-auto px-4 pb-8">
        {results.length === 0 ? <li className="py-8 text-center text-sm text-muted-foreground">{t("noMatch")}</li> : null}
        {results.map((need) => (
          <li key={need.id}>
            <Link
              href={need.pending ? `/needs/local-${need.clientId}` : `/needs/${need.id}`}
              className="block border-b border-black/5 py-3"
              onClick={() => setSearchOpen(false)}
            >
              <span className="block font-semibold leading-snug">{needTitle(need, lang)}</span>
              <span className="text-xs text-muted-foreground">{placeName(need, lang)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MenuDrawer() {
  const { t, lang, setLang, menuOpen, setMenuOpen, hideDemo, setHideDemo, account } = useHelpy();
  const { theme, setTheme } = useTheme();
  const staff = account?.role === "admin" || account?.role === "moderator";
  return (
    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <SheetContent closeLabel={t("close")} side={lang === "fa" ? "left" : "right"} className="w-[min(100%,24rem)] overflow-y-auto bg-background sm:max-w-[24rem]">
        <SheetHeader>
          <SheetTitle className="text-lg font-extrabold tracking-[0.14em]">
            <span dir="ltr">HELPY</span>
          </SheetTitle>
          <SheetDescription>{t("prototype")}</SheetDescription>
        </SheetHeader>
        <div className="px-4">
          <AccountCard />
        </div>
        <div className="px-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("language")}</p>
          <div className="grid grid-cols-3 gap-2">
            {(["en", "it", "fa"] as const).map((code) => (
              <Button key={code} type="button" variant={lang === code ? "default" : "outline"} className="h-11" onClick={() => setLang(code)}>
                {code === "en" ? t("english") : code === "it" ? t("italian") : t("persian")}
              </Button>
            ))}
          </div>
        </div>
        <div className="px-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("theme")}</p>
          <div className="grid grid-cols-3 gap-2">
            {(["light", "dark", "system"] as const).map((mode) => (
              <Button key={mode} type="button" variant={theme === mode ? "default" : "outline"} className="h-11" onClick={() => setTheme(mode)}>
                {mode === "light" ? t("light") : mode === "dark" ? t("dark") : "Auto"}
              </Button>
            ))}
          </div>
        </div>
        <div className="px-4">
          <Button type="button" variant="outline" className="h-11 w-full" onClick={() => setHideDemo(!hideDemo)}>
            {hideDemo ? t("showDemo") : t("hideDemo")}
          </Button>
        </div>
        {account ? (
          <div className="px-4">
            <AccountSecurity part="push" />
          </div>
        ) : null}
        <DriverPanel />
        <nav className="flex flex-col px-4 pb-6 text-sm font-semibold">
          {staff ? (
            <Link href="/moderate" onClick={() => setMenuOpen(false)} className="py-2">
              {t("openModerate")}
            </Link>
          ) : null}
          <Link href="/pledge" onClick={() => setMenuOpen(false)} className="py-2">
            {t("pledgeLink")}
          </Link>
          <Link href="/privacy" onClick={() => setMenuOpen(false)} className="py-2">
            {t("privacyNotice")}
          </Link>
          <Link href="/terms" onClick={() => setMenuOpen(false)} className="py-2">
            {t("terms")}
          </Link>
          <p className="pt-3 font-normal leading-relaxed text-muted-foreground">{t("aboutBody")}</p>
        </nav>
      </SheetContent>
    </Sheet>
  );
}

export function EmergencyFab() {
  const { t } = useHelpy();
  const [open, setOpen] = useState(false);
  return (
    <>
      {open ? (
        <button type="button" className="absolute inset-0 z-30 bg-black/20" aria-label={t("close")} onClick={() => setOpen(false)} />
      ) : null}
      <div className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] end-4 z-40 flex flex-col items-end gap-2">
        {open ? (
          <>
            <Link
              href="/sos"
              onClick={() => setOpen(false)}
              className="inline-flex h-11 items-center rounded-full bg-[#1c1917] px-4 text-sm font-bold text-white shadow-lg"
            >
              {t("sosTitle")}
            </Link>
            <Link
              href="/report"
              onClick={() => setOpen(false)}
              className="inline-flex h-11 items-center rounded-full bg-white px-4 text-sm font-bold text-[#1c1917] shadow-lg"
            >
              {t("reportNeed")}
            </Link>
          </>
        ) : null}
        <button
          type="button"
          className={cn(
            "grid size-14 place-items-center rounded-full bg-primary text-white shadow-[0_10px_24px_rgba(227,6,19,0.4)]",
            open && "rotate-45",
          )}
          aria-label={t("emergency")}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <Plus className="size-8" strokeWidth={2.5} />
        </button>
      </div>
    </>
  );
}
