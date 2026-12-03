"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FillPin } from "@/components/fill-pin";
import { Fraction, UrgencyBadge } from "@/components/need-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { explainError, useHelpy } from "@/components/helpy-context";
import { NeedTools } from "@/components/need-tools";
import { urgencyColor } from "@/lib/format";
import { needStatus, remainingOf } from "@/lib/logic";
import { needTitle, noteText, placeName, unitLabel } from "@/lib/messages";
import type { NeedDetail, SyncOp } from "@/lib/types";

export default function NeedPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { t, tf, fmt, lang, needs, queue, submit, volunteerName, setVolunteerName, deviceId } = useHelpy();
  const [need, setNeed] = useState<NeedDetail | null>(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [quantity, setQuantity] = useState(10);
  const [name, setName] = useState<string | null>(null);
  const shownName = name ?? volunteerName;
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const pending = id.startsWith("local-")
    ? queue.find((item) => item.op.type === "create" && `local-${item.op.clientId}` === id)
    : undefined;

  useEffect(() => {
    if (id.startsWith("local-") || !id) return;
    let stop = false;
    const load = async () => {
      try {
        const response = await fetch(`/api/needs/${id}`, {
          cache: "no-store",
          headers: { "x-device-id": deviceId() },
        });
        if (response.status === 404) {
          if (!stop) setMissing(true);
          return;
        }
        if (!response.ok) throw new Error("bad");
        const data = (await response.json()) as { need: NeedDetail };
        if (!stop) {
          setNeed(data.need);
          setMissing(false);
        }
      } catch {
        if (!stop) setFailed(true);
      }
    };
    void load();
    const timer = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 4000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [deviceId, id]);

  useEffect(() => {
    if (window.location.hash === "#claim") {
      document.getElementById("claim")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [id, need]);

  if (id.startsWith("local-")) {
    const clientId = id.slice("local-".length);
    const synced = needs.find((item) => item.clientId === clientId && !item.pending);
    if (pending && pending.op.type === "create") {
      const op = pending.op;
      return (
        <article className="space-y-4 px-4 py-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#A16207]">{t("waitingToSend")}</p>
          <h2 className="text-2xl font-extrabold leading-tight">
            {needTitle(
              {
                quantityNeeded: op.quantityNeeded,
                unit: op.unit,
                placeEn: op.placeEn,
                placeFa: op.placeFa,
                isSos: op.isSos,
              },
              lang,
            )}
          </h2>
          <p className="text-sm leading-relaxed">{op.note || t("pendingHint")}</p>
          <p className="text-sm text-muted-foreground">{t("pendingHint")}</p>
        </article>
      );
    }
    if (synced) {
      return (
        <div className="space-y-3 px-4 py-8">
          <p>{t("synced")}</p>
          <Link href={`/needs/${synced.id}`} className="font-bold text-primary">
            {t("details")}
          </Link>
        </div>
      );
    }
    return <p className="px-4 py-6 text-sm">{t("pendingHint")}</p>;
  }

  if (!need && !missing && !failed) return <p className="px-4 py-6 text-sm">{t("loading")}</p>;
  if (!need) {
    return (
      <div className="space-y-3 px-4 py-8">
        <p>{t("notFound")}</p>
        <Link href="/needs" className="font-bold text-primary">
          {t("backHome")}
        </Link>
      </div>
    );
  }

  const remaining = remainingOf(need);
  const status = needStatus(need);
  const mine = need.claims.find((claim) => claim.mine && claim.status === "claimed");
  const unit = unitLabel(need.unit, mine?.quantity || quantity || 2, lang);
  const place = placeName(need, lang);
  const pct = need.quantityNeeded === 0 ? 0 : Math.round((need.quantityDelivered / need.quantityNeeded) * 100);

  async function confirmNeed() {
    if (!need || need.confirmedByMe) return;
    setBusy(true);
    const op: SyncOp = {
      id: crypto.randomUUID(),
      type: "confirm",
      clientId: crypto.randomUUID(),
      needId: need.id,
      deviceId: deviceId(),
      actorName: shownName.trim() || null,
    };
    try {
      const result = await submit(op);
      toast.success(result.queued ? t("queuedTitle") : t("confirmedToast"));
      if (!result.queued) {
        const response = await fetch(`/api/needs/${need.id}`, { cache: "no-store", headers: { "x-device-id": deviceId() } });
        if (response.ok) setNeed((await response.json()).need);
      }
    } catch (caught) {
      setError(explainError(caught, t));
    } finally {
      setBusy(false);
    }
  }

  async function claim() {
    if (!need) return;
    if (!shownName.trim()) {
      setError(t("nameRequired"));
      return;
    }
    if (quantity < 1 || quantity > remaining) {
      setError(t("tooMuch"));
      return;
    }
    setBusy(true);
    setError("");
    const op: SyncOp = {
      id: crypto.randomUUID(),
      type: "claim",
      clientId: crypto.randomUUID(),
      needId: need.id,
      deviceId: deviceId(),
      volunteerName: shownName.trim(),
      phone: phone.trim() || null,
      quantity,
      note: note.trim() || null,
    };
    try {
      setVolunteerName(shownName.trim());
      const result = await submit(op);
      toast.success(result.queued ? t("queuedTitle") : t("claimedToast"));
      if (!result.queued) {
        const response = await fetch(`/api/needs/${need.id}`, { cache: "no-store", headers: { "x-device-id": deviceId() } });
        if (response.ok) setNeed((await response.json()).need);
      }
    } catch (caught) {
      setError(explainError(caught, t));
    } finally {
      setBusy(false);
    }
  }

  async function deliver() {
    if (!need || !mine) return;
    setBusy(true);
    setError("");
    const op: SyncOp = {
      id: crypto.randomUUID(),
      type: "deliver",
      clientId: crypto.randomUUID(),
      claimId: mine.id,
      deviceId: deviceId(),
    };
    try {
      const result = await submit(op);
      toast.success(result.queued ? t("queuedTitle") : t("deliveredToast"));
      setConfirmOpen(false);
      if (!result.queued) {
        const response = await fetch(`/api/needs/${need.id}`, { cache: "no-store", headers: { "x-device-id": deviceId() } });
        if (response.ok) setNeed((await response.json()).need);
      }
    } catch (caught) {
      setError(explainError(caught, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="space-y-4 px-4 py-4">
      <div className="flex flex-wrap gap-2">
        {need.isDemo ? <span className="rounded-full bg-[#1c1917] px-2 py-1 text-[11px] font-bold text-white">{t("demo")}</span> : null}
        <UrgencyBadge urgency={need.urgency} sos={need.isSos} />
        <span className="rounded-full bg-white px-2 py-1 text-[11px] font-bold">{t(status === "open" ? "openStatus" : status === "partial" ? "partial" : "fulfilled")}</span>
      </div>
      <h2 className="text-2xl font-extrabold leading-tight">{needTitle(need, lang)}</h2>
      <div className="rounded-3xl bg-white p-4">
        <div className="flex items-center gap-3">
          <FillPin
            delivered={need.quantityDelivered}
            needed={need.quantityNeeded}
            urgency={need.urgency}
            sos={need.isSos}
            label={need.isSos ? "SOS" : `${fmt(need.quantityDelivered)}/${fmt(need.quantityNeeded)}`}
          />
          <div>
            <Fraction delivered={need.quantityDelivered} needed={need.quantityNeeded} className="text-4xl" />
            <p className="text-sm text-muted-foreground">{unitLabel(need.unit, need.quantityNeeded, lang)}</p>
          </div>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#efe8df]">
          <div className="h-full" style={{ width: `${pct}%`, background: urgencyColor(need.urgency, need.isSos) }} />
        </div>
        <p className="mt-2 text-sm">
          {need.quantityDelivered === 0
            ? t("nothingArrived")
            : tf("stillNeeded", { n: fmt(remaining), unit: unitLabel(need.unit, Math.max(remaining, 1), lang) })}
        </p>
        {need.quantityClaimed > 0 ? (
          <p className="text-sm font-semibold">
            {tf("onTheWayLine", { n: fmt(need.quantityClaimed), unit: unitLabel(need.unit, need.quantityClaimed, lang) })}
          </p>
        ) : null}
      </div>
      {need.peopleCount ? <p className="text-sm font-semibold">{tf("peopleLine", { n: fmt(need.peopleCount) })}</p> : null}
      <p className="text-base leading-relaxed">{noteText(need, lang)}</p>
      {need.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={need.photo} alt={t("photoAlt")} className="max-h-72 w-full rounded-3xl object-cover" />
      ) : null}
      <p className="text-sm text-muted-foreground">
        {need.reporterName || t("anonymous")}
        {need.reporterPhone ? (
          <>
            {" · "}
            <a className="font-bold text-primary" dir="ltr" href={`tel:${need.reporterPhone}`}>
              {t("callReporter")}
            </a>
          </>
        ) : null}
      </p>
      <NeedTools need={need} />
      <Link href={`/map?need=${need.id}`} className="inline-flex font-bold text-primary">
        {t("showOnMap")}
      </Link>
      <section className="rounded-3xl bg-white p-4">
        <p className="font-bold">{tf("confirmedCount", { n: fmt(need.confirmations) })}</p>
        <Button type="button" className="mt-3 h-11 w-full" disabled={busy || need.confirmedByMe} onClick={() => void confirmNeed()}>
          {need.confirmedByMe ? t("confirmed") : t("confirm")}
        </Button>
      </section>
      {need.claims.some((claim) => claim.status === "claimed") ? (
        <section className="space-y-2">
          <h3 className="font-extrabold">{t("whoIsComing")}</h3>
          {need.claims.filter((claim) => claim.status === "claimed").map((claim) => (
            <div key={claim.id} className="rounded-2xl bg-white px-3 py-3 text-sm">
              <p className="font-bold">
                {claim.volunteerName}
                {claim.mine ? ` · ${t("you")}` : ""}
              </p>
              <p>
                <span dir="ltr" className="tabular-nums">{fmt(claim.quantity)}</span> {unitLabel(need.unit, claim.quantity, lang)} ·{" "}
                {claim.status === "delivered" ? t("deliveredWord") : t("coming")}
              </p>
              {claim.note ? <p className="text-muted-foreground">{claim.note}</p> : null}
            </div>
          ))}
        </section>
      ) : null}
      {need.claims.some((claim) => claim.status === "delivered") ? (
        <section className="space-y-2">
          <h3 className="font-extrabold">{t("deliveredHistory")}</h3>
          {need.claims.filter((claim) => claim.status === "delivered").map((claim) => (
            <div key={claim.id} className="rounded-2xl bg-white px-3 py-3 text-sm">
              <p className="font-bold">
                {claim.volunteerName}
                {claim.mine ? ` · ${t("you")}` : ""}
              </p>
              <p>
                <span dir="ltr" className="tabular-nums">{fmt(claim.quantity)}</span> {unitLabel(need.unit, claim.quantity, lang)} · {t("deliveredWord")}
              </p>
            </div>
          ))}
        </section>
      ) : null}
      {mine ? (
        <Button type="button" className="h-12 w-full text-base font-bold" onClick={() => setConfirmOpen(true)}>
          {t("markDelivered")}
        </Button>
      ) : null}
      {!mine && status !== "fulfilled" && remaining > 0 ? (
        <form
          id="claim"
          className="scroll-mt-4 space-y-3 rounded-3xl bg-white p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void claim();
          }}
        >
          <h3 className="font-extrabold">{t("imBringing")}</h3>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" className="size-11" onClick={() => setQuantity((value) => Math.max(1, value - 1))}>
              −
            </Button>
            <Input
              inputMode="numeric"
              className="h-11 text-center font-bold"
              value={String(quantity)}
              onChange={(event) => setQuantity(Number(event.target.value.replace(/[^\d]/g, "")) || 0)}
            />
            <Button type="button" variant="outline" className="size-11" onClick={() => setQuantity((value) => Math.min(remaining, value + 1))}>
              +
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">{unit}</p>
          <div>
            <Label htmlFor="driver">{t("yourName")}</Label>
            <Input id="driver" className="mt-1 h-11" maxLength={60} value={shownName} onChange={(event) => setName(event.target.value)} />
          </div>
          <div>
            <Label htmlFor="driver-phone">
              {t("yourPhone")} <span className="font-normal text-muted-foreground">({t("optional")})</span>
            </Label>
            <Input id="driver-phone" dir="ltr" className="mt-1 h-11" maxLength={24} value={phone} onChange={(event) => setPhone(event.target.value)} />
          </div>
          <div>
            <Label htmlFor="claim-note">{t("claimNote")}</Label>
            <Textarea id="claim-note" className="mt-1" maxLength={180} value={note} placeholder={t("claimNotePlaceholder")} onChange={(event) => setNote(event.target.value)} />
          </div>
          <Button type="submit" disabled={busy} className="h-12 w-full text-base font-bold">
            {busy ? t("sending") : t("claimLoad")}
          </Button>
        </form>
      ) : null}
      {!mine && remaining <= 0 && status !== "fulfilled" ? <p className="text-sm">{t("enoughOnTheWay")}</p> : null}
      {status === "fulfilled" ? <p className="text-sm">{t("coveredBody")}</p> : null}
      {error ? <p className="text-sm font-semibold text-[#E30613]">{error}</p> : null}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("confirmDeliverTitle")}</DialogTitle>
            <DialogDescription>
              {mine ? tf("confirmDeliverBody", { n: fmt(mine.quantity), unit: unitLabel(need.unit, mine.quantity, lang), place }) : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-col">
            <Button type="button" className="h-11" disabled={busy} onClick={() => void deliver()}>
              {t("markDelivered")}
            </Button>
            <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>
              {t("cancel")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
}
