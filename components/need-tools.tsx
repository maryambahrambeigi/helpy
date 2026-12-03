"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useHelpy } from "@/components/helpy-context";
import type { NeedDetail } from "@/lib/types";

export function NeedTools({ need }: { need: NeedDetail }) {
  const { t } = useHelpy();
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");
  const [sent, setSent] = useState(false);
  const [link, setLink] = useState("");
  useEffect(() => {
    setLink(`${window.location.origin}/needs/${need.id}`);
  }, [need.id]);
  const destination = `${need.lat},${need.lng}`;
  const route = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${destination}`;

  async function report() {
    const response = await fetch(`/api/needs/${need.id}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, details }),
    });
    if (response.ok) {
      setSent(true);
      toast.success(t("reportThanks"));
    }
  }

  async function share() {
    const url = link || window.location.href;
    if (navigator.share) {
      await navigator.share({ title: "HELPY", url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(url);
    toast.success(t("copied"));
  }

  return (
    <section className="space-y-3 rounded-3xl bg-card p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t("progress")}</p>
      <p className="text-3xl font-extrabold">
        {need.quantityDelivered}/{need.quantityNeeded}
      </p>
      {need.precise ? null : <p className="text-sm text-muted-foreground">{t("approximate")}</p>}
      {need.removed ? (
        <p className="text-sm">
          <span className="font-bold">{t("removedNotice")}</span> {need.removalReason}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <a className="inline-flex h-11 items-center rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground" href={route}>
          {t("route")}
        </a>
        <Button type="button" variant="outline" className="h-11" onClick={() => void share()}>
          {t("share")}
        </Button>
      </div>
      {link ? (
        <div>
          <p className="text-sm font-bold">{t("qrTitle")}</p>
          <p className="mb-2 text-xs text-muted-foreground">{t("qrHint")}</p>
          <QRCodeSVG value={link} size={148} />
        </div>
      ) : null}
      <form
        className="space-y-2 border-t border-border pt-3"
        onSubmit={(event) => {
          event.preventDefault();
          void report();
        }}
      >
        <p className="text-sm font-bold">{t("reportContent")}</p>
        <select className="h-11 w-full rounded-xl border bg-background px-3" value={reason} onChange={(event) => setReason(event.target.value)} aria-label={t("reportContent")}>
          <option value="spam">{t("reasonSpam")}</option>
          <option value="illegal">{t("reasonIllegal")}</option>
          <option value="privacy">{t("reasonPrivacy")}</option>
          <option value="harm">{t("reasonHarm")}</option>
          <option value="other">{t("reasonOther")}</option>
        </select>
        <textarea className="min-h-20 w-full rounded-xl border bg-background p-3 text-sm" value={details} onChange={(event) => setDetails(event.target.value)} aria-label={t("detailReason")} />
        <Button type="submit" variant="outline" className="h-11 w-full" disabled={sent}>
          {sent ? t("reportThanks") : t("reportContent")}
        </Button>
      </form>
    </section>
  );
}
