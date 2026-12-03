"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { dictionary, type DictKey } from "@/lib/dictionary";
import { getDeviceId } from "@/lib/device";
import { formatNumber } from "@/lib/format";
import { flushQueue, listQueue, sendOp, type QueueItem } from "@/lib/queue";
import type { Account, Lang, Need, SyncOp } from "@/lib/types";

type HelpyContextValue = {
  lang: Lang;
  dir: "ltr" | "rtl";
  setLang: (lang: Lang) => void;
  t: (key: DictKey) => string;
  tf: (key: DictKey, vars: Record<string, string | number>) => string;
  fmt: (value: number) => string;
  needs: Need[];
  loading: boolean;
  error: boolean;
  offline: boolean;
  stale: boolean;
  refresh: () => Promise<void>;
  queue: QueueItem[];
  queueCount: number;
  submit: (op: SyncOp) => Promise<{ queued: boolean; needId?: string; claimId?: string; similarNeedId?: string }>;
  flush: () => Promise<void>;
  volunteerName: string;
  setVolunteerName: (name: string) => void;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  hideDemo: boolean;
  setHideDemo: (hide: boolean) => void;
  deviceId: () => string;
  account: Account | null;
  authEnabled: boolean;
  refreshAccount: () => Promise<void>;
  signOut: () => Promise<void>;
};

const HelpyContext = createContext<HelpyContextValue | null>(null);

function readCachedNeeds(): Need[] {
  try {
    const raw = localStorage.getItem("helpy-needs");
    return raw ? (JSON.parse(raw) as Need[]) : [];
  } catch {
    return [];
  }
}

function fill(template: string, vars: Record<string, string | number>) {
  return Object.entries(vars).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, String(value)), template);
}

function pendingNeed(item: QueueItem): Need | null {
  if (item.op.type !== "create") return null;
  const op = item.op;
  return {
    id: `local-${op.clientId}`,
    clientId: op.clientId,
    category: op.category,
    unit: op.unit,
    quantityNeeded: op.quantityNeeded,
    quantityDelivered: 0,
    quantityClaimed: 0,
    urgency: op.isSos ? "critical" : op.urgency,
    noteEn: op.note,
    noteIt: op.note,
    noteFa: op.note,
    placeEn: op.placeEn,
    placeIt: op.placeIt,
    placeFa: op.placeFa,
    lat: op.lat,
    lng: op.lng,
    confirmations: 0,
    isDemo: false,
    isSos: op.isSos,
    hasPhoto: Boolean(op.photo),
    peopleCount: op.peopleCount,
    reporterName: op.reporterName,
    reporterPhone: op.reporterPhone,
    createdAt: item.createdAt,
    updatedAt: item.createdAt,
    pending: true,
  };
}

export function explainError(error: unknown, t: (key: DictKey) => string) {
  const code = error instanceof Error ? error.message : "";
  if (code === "too_much") return t("tooMuch");
  if (code === "not_your_claim") return t("notYourClaim");
  if (code === "bad_quantity") return t("badQuantity");
  if (code === "not_found") return t("notFound");
  if (code === "photo_too_large") return t("photoError");
  if (code === "consent_required") return t("consentRequired");
  if (code === "rate_limited") return t("rateLimited");
  if (code === "restricted") return t("restricted");
  return t("couldNotSend");
}

export function HelpyProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [volunteerName, setVolunteerNameState] = useState("");
  const [needs, setNeeds] = useState<Need[]>([]);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [offline, setOffline] = useState(false);
  const [stale, setStale] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [hideDemo, setHideDemoState] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [authEnabled, setAuthEnabled] = useState(true);

  const t = useCallback((key: DictKey) => dictionary[lang][key], [lang]);
  const tf = useCallback(
    (key: DictKey, vars: Record<string, string | number>) => fill(dictionary[lang][key], vars),
    [lang],
  );
  const fmt = useCallback((value: number) => formatNumber(value, lang), [lang]);

  const reloadQueue = useCallback(async () => {
    try {
      setQueue(await listQueue());
    } catch {
      setQueue([]);
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/needs", { cache: "no-store" });
      if (!response.ok) {
        if (navigator.onLine) {
          setOffline(false);
          setStale(false);
          const cached = readCachedNeeds();
          if (cached.length > 0) setNeeds(cached);
          setError(cached.length === 0);
          return;
        }
        throw new Error("bad");
      }
      const data = (await response.json()) as { needs: Need[] };
      setNeeds(data.needs);
      setOffline(false);
      setStale(false);
      setError(false);
      localStorage.setItem("helpy-needs", JSON.stringify(data.needs));
    } catch {
      setOffline(true);
      const cached = readCachedNeeds();
      if (cached.length > 0) {
        setNeeds(cached);
        setStale(true);
        setError(false);
      } else {
        setError(true);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const flush = useCallback(async () => {
    const result = await flushQueue();
    await reloadQueue();
    await refresh();
    if (result.sent > 0) toast.success(dictionary[lang].synced);
  }, [lang, refresh, reloadQueue]);

  const refreshAccount = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (!response.ok) {
        setAccount(null);
        return;
      }
      const data = (await response.json()) as { account: Account | null; authEnabled?: boolean };
      setAccount(data.account ?? null);
      setAuthEnabled(data.authEnabled !== false);
    } catch {
      setAccount(null);
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clearing the local session still drops the name from this screen.
    }
    setAccount(null);
  }, []);

  const submit = useCallback(
    async (op: SyncOp) => {
      const outcome = await sendOp(op);
      await reloadQueue();
      if (!outcome.queued) await refresh();
      return {
        queued: outcome.queued,
        needId: outcome.result?.needId,
        claimId: outcome.result?.claimId,
        similarNeedId: outcome.result?.similarNeedId,
      };
    },
    [refresh, reloadQueue],
  );

  useEffect(() => {
    // First paint must match the server. Saved language and the offline list are applied after mount.
    /* eslint-disable react-hooks/set-state-in-effect */
    const stored = localStorage.getItem("helpy-lang");
    if (stored === "fa" || stored === "it" || stored === "en") setLangState(stored);
    else {
      const nav = navigator.language.toLowerCase();
      if (nav.startsWith("fa")) setLangState("fa");
      else if (nav.startsWith("it")) setLangState("it");
    }
    setHideDemoState(localStorage.getItem("helpy-hide-demo") === "1");
    setVolunteerNameState(localStorage.getItem("helpy-name") ?? "");
    const cached = readCachedNeeds();
    if (cached.length > 0) {
      setNeeds(cached);
      setLoading(false);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "fa" ? "fa" : "en";
    document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  }, [lang]);

  useEffect(() => {
    const kick = window.setTimeout(() => {
      void refresh();
      void reloadQueue();
      void refreshAccount();
    }, 0);
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      if (queue.length > 0 && navigator.onLine) void flush();
      else void refresh();
    }, 4000);
    const onOnline = () => void flush();
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.clearTimeout(kick);
      window.clearInterval(timer);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [flush, queue.length, refresh, refreshAccount, reloadQueue]);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((registration) => void registration.unregister());
      }).catch(() => undefined);
      return;
    }
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "helpy-flush") void flush();
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [flush]);

  const setLang = useCallback((next: Lang) => {
    localStorage.setItem("helpy-lang", next);
    setLangState(next);
  }, []);

  const setHideDemo = useCallback((hide: boolean) => {
    localStorage.setItem("helpy-hide-demo", hide ? "1" : "0");
    setHideDemoState(hide);
  }, []);

  const setVolunteerName = useCallback((name: string) => {
    localStorage.setItem("helpy-name", name);
    setVolunteerNameState(name);
  }, []);

  const visibleNeeds = useMemo(() => {
    const known = new Set(needs.map((need) => need.clientId).filter(Boolean));
    const pending = queue.flatMap((item) => {
      const need = pendingNeed(item);
      if (!need || known.has(need.clientId)) return [];
      return [need];
    });
    return [...pending, ...needs].filter((need) => (hideDemo ? !need.isDemo : true));
  }, [hideDemo, needs, queue]);

  const value = useMemo<HelpyContextValue>(
    () => ({
      lang,
      dir: lang === "fa" ? "rtl" : "ltr",
      setLang,
      t,
      tf,
      fmt,
      needs: visibleNeeds,
      loading,
      error,
      offline,
      stale,
      refresh,
      queue,
      queueCount: queue.length,
      submit,
      flush,
      volunteerName,
      setVolunteerName,
      menuOpen,
      setMenuOpen,
      searchOpen,
      setSearchOpen,
      deviceId: getDeviceId,
      hideDemo,
      setHideDemo,
      account,
      authEnabled,
      refreshAccount,
      signOut,
    }),
    [
      lang,
      setLang,
      t,
      tf,
      fmt,
      visibleNeeds,
      loading,
      error,
      offline,
      stale,
      refresh,
      queue,
      submit,
      flush,
      volunteerName,
      setVolunteerName,
      menuOpen,
      searchOpen,
      hideDemo,
      setHideDemo,
      account,
      authEnabled,
      refreshAccount,
      signOut,
    ],
  );

  return <HelpyContext.Provider value={value}>{children}</HelpyContext.Provider>;
}

export function useHelpy() {
  const value = useContext(HelpyContext);
  if (!value) throw new Error("useHelpy must be used inside HelpyProvider");
  return value;
}
