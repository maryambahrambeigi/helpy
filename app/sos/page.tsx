"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { LocationField, type LocationValue } from "@/components/location-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { explainError, useHelpy } from "@/components/helpy-context";
import { cn } from "@/lib/utils";
import type { SyncOp } from "@/lib/types";

export default function SosPage() {
  const { t, submit, deviceId } = useHelpy();
  const [location, setLocation] = useState<LocationValue | null>(null);
  const [note, setNote] = useState("");
  const [people, setPeople] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ queued: boolean; href: string } | null>(null);

  async function send() {
    if (!location) {
      setError(t("pickPlace"));
      return;
    }
    const peopleCount = people === "" ? null : Number(people);
    if (peopleCount != null && (!Number.isInteger(peopleCount) || peopleCount < 1)) {
      setError(t("badPeople"));
      return;
    }
    setBusy(true);
    setError("");
    const clientId = crypto.randomUUID();
    const op: SyncOp = {
      id: crypto.randomUUID(),
      type: "create",
      clientId,
      category: "medical",
      unit: "response",
      quantityNeeded: 1,
      urgency: "critical",
      note: note.trim() || t("sosDefaultNote"),
      photo: null,
      placeEn: location.placeEn,
      placeIt: location.placeIt,
      placeFa: location.placeFa,
      lat: location.lat,
      lng: location.lng,
      reporterName: null,
      reporterPhone: null,
      peopleCount,
      deviceId: deviceId(),
      consent: true,
      isSos: true,
    };
    try {
      const result = await submit(op);
      setDone({
        queued: result.queued,
        href: result.needId ? `/map?need=${result.needId}` : "/map",
      });
      toast.success(result.queued ? t("queuedTitle") : t("sosSent"));
    } catch (caught) {
      setError(explainError(caught, t));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-4 px-4 py-8">
        <h2 className="text-2xl font-extrabold">{done.queued ? t("queuedTitle") : t("sosSent")}</h2>
        <p>{done.queued ? t("queuedNotice") : t("sosBody")}</p>
        <Link href={done.href} className={cn(buttonVariants(), "h-12 w-full text-base font-bold")}>
          {t("seeOnMap")}
        </Link>
      </div>
    );
  }

  return (
    <form
      className="space-y-4 px-4 py-4"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <div>
        <h2 className="text-2xl font-extrabold text-primary">{t("sosTitle")}</h2>
        <p className="mt-1 text-sm leading-relaxed">{t("sosBody")}</p>
      </div>
      <p className="text-sm font-bold">{t("sosPlace")}</p>
      <LocationField value={location} onChange={setLocation} />
      <div>
        <Label htmlFor="sos-people">
          {t("people")} <span className="font-normal text-muted-foreground">({t("optional")})</span>
        </Label>
        <Input
          id="sos-people"
          inputMode="numeric"
          className="mt-2 h-12 bg-white text-center text-lg font-bold"
          value={people}
          onChange={(event) => setPeople(event.target.value.replace(/[^\d]/g, "").slice(0, 7))}
        />
      </div>
      <Textarea maxLength={280} value={note} placeholder={t("sosDefaultNote")} onChange={(event) => setNote(event.target.value)} className="bg-white" />
      {error ? <p className="text-sm font-semibold text-[#E30613]">{error}</p> : null}
      <Button type="submit" disabled={busy} className="h-12 w-full text-base font-bold">
        {busy ? t("sending") : t("sendSos")}
      </Button>
    </form>
  );
}
