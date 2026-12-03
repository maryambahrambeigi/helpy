"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { useHelpy } from "@/components/helpy-context";
import { placeName, unitLabel } from "@/lib/messages";
import type { ProfileDelivery, ProfileRequest } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function ProfilePage() {
  const { t, tf, fmt, lang, account, signOut } = useHelpy();
  const [requests, setRequests] = useState<ProfileRequest[]>([]);
  const [deliveries, setDeliveries] = useState<ProfileDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [appeal, setAppeal] = useState("");

  useEffect(() => {
    if (!account) {
      setLoading(false);
      return;
    }
    let stop = false;
    const load = async () => {
      try {
        const response = await fetch("/api/auth/profile", { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as { requests: ProfileRequest[]; deliveries: ProfileDelivery[] };
        if (!stop) {
          setRequests(data.requests);
          setDeliveries(data.deliveries);
        }
      } catch {
        // The profile shell still shows the helper code if the lists cannot be loaded.
      } finally {
        if (!stop) setLoading(false);
      }
    };
    void load();
    return () => {
      stop = true;
    };
  }, [account]);

  if (!account) {
    return (
      <div className="space-y-4 px-4 py-8">
        <h2 className="text-2xl font-extrabold">{t("yourProfile")}</h2>
        <p className="text-sm leading-relaxed">{t("accountOptional")}</p>
        <Link href="/account" className={cn(buttonVariants(), "h-12 w-full text-base font-bold")}>
          {t("signIn")}
        </Link>
      </div>
    );
  }

  const when = (iso: string) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString(lang === "fa" ? "fa-IR" : "en-GB", { dateStyle: "medium", timeStyle: "short" });
  };

  return (
    <div className="space-y-5 px-4 py-4">
      <div>
        <h2 className="text-2xl font-extrabold">{account.displayName ?? t("yourProfile")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("profileHint")}</p>
        <p dir="ltr" className="mt-2 text-sm text-muted-foreground">
          {account.email}
        </p>
      </div>
      <div className="rounded-3xl bg-white p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("helperCode")}</p>
        <p dir="ltr" className="font-mono text-2xl font-bold tracking-wide">
          {account.helperCode}
        </p>
      </div>
      <section>
        <h3 className="mb-2 font-extrabold">{t("myRequests")}</h3>
        {loading ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : null}
        {!loading && requests.length === 0 ? <p className="text-sm text-muted-foreground">{t("noRequests")}</p> : null}
        <ul className="space-y-2">
          {requests.map((item) => (
            <li key={item.id}>
              <Link href={`/needs/${item.id}`} className="block rounded-2xl bg-white px-3 py-3">
                <span className="block font-bold">{item.isSos ? t("sosTitle") : t(item.category)}</span>
                <span className="text-sm text-muted-foreground">{placeName(item, lang)}</span>
                {item.peopleCount ? (
                  <span className="mt-1 block text-sm">{tf("peopleLine", { n: fmt(item.peopleCount) })}</span>
                ) : null}
                <span className="mt-1 block text-xs text-muted-foreground">{when(item.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="mb-2 font-extrabold">{t("myDeliveries")}</h3>
        {!loading && deliveries.length === 0 ? <p className="text-sm text-muted-foreground">{t("noDeliveries")}</p> : null}
        <ul className="space-y-2">
          {deliveries.map((item) => (
            <li key={item.id}>
              <Link href={`/needs/${item.needId}`} className="block rounded-2xl bg-white px-3 py-3">
                <span className="block font-bold">{t(item.category)}</span>
                <span className="text-sm text-muted-foreground">{placeName(item, lang)}</span>
                <span className="mt-1 block text-sm">
                  {fmt(item.quantity)} {unitLabel(item.unit, item.quantity, lang)} · {t("deliveredWord")}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">{when(item.deliveredAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {account.restricted ? <p className="rounded-2xl bg-card p-3 text-sm">{t("restricted")} {account.restrictionReason}</p> : null}
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          void fetch("/api/appeals", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: appeal }),
          }).then((response) => {
            if (response.ok) setAppeal("");
          });
        }}
      >
        <label className="text-sm font-bold" htmlFor="appeal">
          {t("appeal")}
        </label>
        <textarea id="appeal" className="min-h-20 w-full rounded-xl border bg-card p-3 text-sm" value={appeal} onChange={(event) => setAppeal(event.target.value)} placeholder={t("appealHint")} />
        <Button type="submit" variant="outline" className="h-11 w-full bg-white">
          {t("appeal")}
        </Button>
      </form>
      <Button
        type="button"
        variant="outline"
        className="h-12 w-full bg-white"
        onClick={() =>
          void fetch("/api/account/export").then(async (response) => {
            if (!response.ok) return;
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = "helpy-data.json";
            anchor.click();
            URL.revokeObjectURL(url);
          })
        }
      >
        {t("downloadData")}
      </Button>
      <Button
        type="button"
        variant="outline"
        className="h-12 w-full bg-white"
        onClick={() => {
          if (!window.confirm(t("deleteConfirm"))) return;
          void fetch("/api/account/delete", { method: "POST" }).then(() => signOut());
        }}
      >
        {t("deleteAccount")}
      </Button>
      <Button type="button" variant="outline" className="h-12 w-full bg-white text-base" onClick={() => void signOut()}>
        {t("signOut")}
      </Button>
    </div>
  );
}
