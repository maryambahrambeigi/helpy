"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { CategoryGlyph } from "@/components/icons";
import { LocationField, type LocationValue } from "@/components/location-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { explainError, useHelpy } from "@/components/helpy-context";
import { suggestCategory } from "@/lib/suggest";
import { unitLabel } from "@/lib/messages";
import { CATEGORIES, CATEGORY_UNITS, URGENCIES, type Category, type SyncOp, type Unit, type Urgency } from "@/lib/types";
import { cn } from "@/lib/utils";

async function compressPhoto(file: File) {
  const bitmap = await createImageBitmap(file);
  const max = 960;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("photo");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.72);
}

export function ReportForm() {
  const { t, lang, submit, setVolunteerName, volunteerName, account, deviceId } = useHelpy();
  const [category, setCategory] = useState<Category | null>(null);
  const [unit, setUnit] = useState<Unit>("blankets");
  const [quantity, setQuantity] = useState(10);
  const [qtyTouched, setQtyTouched] = useState(false);
  const [urgency, setUrgency] = useState<Urgency>("high");
  const [location, setLocation] = useState<LocationValue | null>(null);
  const [note, setNote] = useState("");
  const [people, setPeople] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const shownName = name ?? volunteerName;
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ queued: boolean; href: string } | null>(null);

  function chooseCategory(next: Category) {
    setCategory(next);
    const allowed = CATEGORY_UNITS[next];
    setUnit(allowed[0]);
    if (!qtyTouched) setQuantity(next === "medical" ? 4 : next === "water" ? 40 : 10);
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    try {
      const data = await compressPhoto(file);
      if (data.length > 540_000) {
        setError(t("photoError"));
        return;
      }
      setPhoto(data);
      setError("");
    } catch {
      setError(t("photoError"));
    }
  }

  async function onSubmit() {
    if (!location) {
      setError(t("pickPlace"));
      return;
    }
    if (quantity < 1) {
      setError(t("badQuantity"));
      return;
    }
    const peopleCount = Number(people);
    if (!Number.isInteger(peopleCount) || peopleCount < 1) {
      setError(t("badPeople"));
      return;
    }
    if (!consent) {
      setError(t("consentRequired"));
      return;
    }
    const suggested = note.trim() ? suggestCategory(note) : null;
    const chosen = category ?? suggested;
    if (!chosen) {
      setError(t("pickCategory"));
      return;
    }
    if (!category && suggested) setCategory(suggested);
    setBusy(true);
    setError("");
    const clientId = crypto.randomUUID();
    const op: SyncOp = {
      id: crypto.randomUUID(),
      type: "create",
      clientId,
      category: chosen,
      unit,
      quantityNeeded: quantity,
      urgency,
      note: note.trim(),
      photo,
      placeEn: location.placeEn,
      placeIt: location.placeIt,
      placeFa: location.placeFa,
      lat: location.lat,
      lng: location.lng,
      reporterName: shownName.trim() || null,
      reporterPhone: phone.trim() || null,
      peopleCount,
      deviceId: deviceId(),
      consent: true,
      isSos: false,
    };
    try {
      if (shownName.trim()) setVolunteerName(shownName.trim());
      const result = await submit(op);
      if (result.similarNeedId) toast.message(t("similarNearby"));
      const href = result.needId ? `/needs/${result.needId}` : `/needs/local-${clientId}`;
      setDone({ queued: result.queued, href });
      toast.success(result.queued ? t("queuedTitle") : t("reportSent"));
    } catch (caught) {
      setError(explainError(caught, t));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-4 px-4 py-8">
        <h2 className="text-2xl font-extrabold">{done.queued ? t("queuedTitle") : t("reportSuccessTitle")}</h2>
        <p className="text-sm leading-relaxed">{done.queued ? t("queuedNotice") : t("reportSent")}</p>
        <Link href={done.href} className={cn(buttonVariants(), "h-12 w-full text-base font-bold")}>
          {t("details")}
        </Link>
        <Link href="/map" className={cn(buttonVariants({ variant: "outline" }), "h-12 w-full bg-white text-base")}>
          {t("seeOnMap")}
        </Link>
        <Button variant="ghost" className="h-11 w-full" onClick={() => setDone(null)}>
          {t("anotherReport")}
        </Button>
      </div>
    );
  }

  const units = category ? CATEGORY_UNITS[category] : [];

  return (
    <form
      className="space-y-5 px-4 py-4"
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit();
      }}
    >
      <div>
        <h2 className="text-xl font-extrabold">{t("requestHelp")}</h2>
        <p className="text-sm text-muted-foreground">{account ? t("linkedAccount") : t("anonymousOk")}</p>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-bold">{t("category")}</legend>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              onClick={() => chooseCategory(item)}
              className={cn(
                "flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border bg-white px-2 py-3 text-sm font-bold",
                category === item ? "border-primary ring-2 ring-primary" : "border-black/10",
              )}
            >
              <CategoryGlyph category={item} />
              {t(item)}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <Label htmlFor="quantity">{t("quantity")}</Label>
        <div className="mt-2 flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="size-12 bg-white text-xl"
            aria-label={t("stepDown")}
            onClick={() => {
              setQtyTouched(true);
              setQuantity((value) => Math.max(1, value - 1));
            }}
          >
            −
          </Button>
          <Input
            id="quantity"
            inputMode="numeric"
            className="h-12 bg-white text-center text-lg font-bold"
            value={String(quantity)}
            onChange={(event) => {
              setQtyTouched(true);
              const next = Number(event.target.value.replace(/[^\d]/g, ""));
              setQuantity(Number.isFinite(next) ? Math.min(100000, next) : 0);
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="size-12 bg-white text-xl"
            aria-label={t("stepUp")}
            onClick={() => {
              setQtyTouched(true);
              setQuantity((value) => Math.min(100000, value + 1));
            }}
          >
            +
          </Button>
        </div>
        {units.length > 1 ? (
          <div className="mt-2 flex gap-2">
            {units.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={unit === item}
                onClick={() => setUnit(item)}
                className={cn(
                  "rounded-full px-3 py-2 text-sm font-semibold",
                  unit === item ? "bg-primary text-white" : "bg-white",
                )}
              >
                {unitLabel(item, quantity || 2, lang)}
              </button>
            ))}
          </div>
        ) : category ? (
          <p className="mt-2 text-sm font-semibold">{unitLabel(unit, quantity || 2, lang)}</p>
        ) : null}
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-bold">{t("urgency")}</legend>
        <div className="grid grid-cols-4 gap-2">
          {URGENCIES.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={urgency === item}
              onClick={() => setUrgency(item)}
              className={cn(
                "h-11 rounded-xl text-xs font-bold",
                urgency === item ? "bg-[#1c1917] text-white" : "bg-white",
              )}
            >
              {t(item)}
            </button>
          ))}
        </div>
      </fieldset>
      <LocationField value={location} onChange={setLocation} />
      <div>
        <Label htmlFor="people">{t("people")}</Label>
        <Input
          id="people"
          inputMode="numeric"
          className="mt-2 h-12 bg-white text-center text-lg font-bold"
          value={people}
          onChange={(event) => setPeople(event.target.value.replace(/[^\d]/g, "").slice(0, 7))}
        />
      </div>
      <div>
        <Label htmlFor="note">{t("note")}</Label>
        <Textarea
          id="note"
          maxLength={280}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder={t("notePlaceholder")}
          className="mt-2 bg-white"
        />
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t("healthWarning")}</p>
      </div>
      <div>
        <Label htmlFor="photo">
          {t("photo")} <span className="font-normal text-muted-foreground">({t("optional")})</span>
        </Label>
        <Input
          id="photo"
          type="file"
          accept="image/*"
          capture="environment"
          className="mt-2 h-11 bg-white"
          onChange={(event) => void onPhoto(event.target.files?.[0])}
        />
        {photo ? (
          <div className="mt-2">
            {/* Data URLs are created on this phone; next/image does not optimize them. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt={t("photoAlt")} className="max-h-48 w-full rounded-2xl object-cover" />
            <Button type="button" variant="ghost" className="mt-1" onClick={() => setPhoto(null)}>
              {t("removePhoto")}
            </Button>
          </div>
        ) : null}
      </div>
      {contactOpen ? (
        <div className="grid gap-3">
          <div>
            <Label htmlFor="name">
              {t("yourName")} <span className="font-normal text-muted-foreground">({t("optional")})</span>
            </Label>
            <Input id="name" maxLength={60} value={shownName} onChange={(event) => setName(event.target.value)} className="mt-2 h-11 bg-white" />
          </div>
          <div>
            <Label htmlFor="phone">
              {t("yourPhone")} <span className="font-normal text-muted-foreground">({t("optional")})</span>
            </Label>
            <Input
              id="phone"
              dir="ltr"
              inputMode="tel"
              maxLength={24}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className="mt-2 h-11 bg-white"
            />
          </div>
        </div>
      ) : (
        <button type="button" className="text-sm font-bold text-primary" onClick={() => setContactOpen(true)}>
          {t("addContact")}
        </button>
      )}
      <label className="flex items-start gap-3 text-sm leading-relaxed">
        <input type="checkbox" className="mt-1 size-4" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
        <span>
          {t("consentReport")}{" "}
          <Link href="/privacy" className="font-bold text-primary">
            {t("privacyNotice")}
          </Link>
        </span>
      </label>
      {error ? (
        <p role="alert" className="text-sm font-semibold text-[#E30613]">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={busy} className="h-12 w-full text-base font-bold">
        {busy ? t("sending") : t("submitReport")}
      </Button>
    </form>
  );
}
