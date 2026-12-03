import { formatNumber } from "./format";
import type { Lang, Unit } from "./types";

const UNIT_EN: Record<Unit, [string, string]> = {
  blankets: ["blanket", "blankets"],
  heaters: ["heater", "heaters"],
  rations: ["food ration", "food rations"],
  liters: ["liter", "liters"],
  containers: ["container", "containers"],
  tents: ["tent", "tents"],
  kits: ["medical kit", "medical kits"],
  response: ["response", "responses"],
  units: ["unit", "units"],
};

const UNIT_IT: Record<Unit, string> = {
  blankets: "coperte",
  heaters: "stufe",
  rations: "razioni",
  liters: "litri",
  containers: "taniche",
  tents: "tende",
  kits: "kit",
  response: "interventi",
  units: "unità",
};

const UNIT_FA: Record<Unit, string> = {
  blankets: "پتو",
  heaters: "بخاری",
  rations: "سهمیه غذا",
  liters: "لیتر",
  containers: "گالن",
  tents: "چادر",
  kits: "کیت پزشکی",
  response: "امداد",
  units: "واحد",
};

export function unitLabel(unit: Unit, quantity: number, lang: Lang) {
  if (lang === "fa") return UNIT_FA[unit];
  if (lang === "it") return UNIT_IT[unit];
  return quantity === 1 ? UNIT_EN[unit][0] : UNIT_EN[unit][1];
}

export function placeName(place: { placeEn: string; placeIt?: string; placeFa: string }, lang: Lang) {
  if (lang === "fa") return place.placeFa;
  if (lang === "it" && place.placeIt) return place.placeIt;
  return place.placeEn;
}

export function noteText(note: { noteEn: string; noteIt?: string; noteFa: string }, lang: Lang) {
  if (lang === "fa" && note.noteFa.trim()) return note.noteFa;
  if (lang === "it" && note.noteIt?.trim()) return note.noteIt;
  return note.noteEn;
}

export function needTitle(
  need: {
    quantityNeeded: number;
    unit: Unit;
    placeEn: string;
    placeFa: string;
    isSos: boolean;
  },
  lang: Lang,
) {
  const place = placeName(need, lang);
  if (need.isSos) {
    if (lang === "fa") return `درخواست فوری در ${place}`;
    if (lang === "it") return `SOS a ${place}`;
    return `SOS in ${place}`;
  }
  const unit = unitLabel(need.unit, need.quantityNeeded, lang);
  if (lang === "fa") {
    return `نیاز به ${formatNumber(need.quantityNeeded, "fa")} ${unit} در ${place}`;
  }
  if (lang === "it") return `Servono ${need.quantityNeeded} ${unit} a ${place}`;
  return `Need for ${need.quantityNeeded} ${unit} in ${place}`;
}

export function reportEvent(need: {
  isSos: boolean;
  quantityNeeded: number;
  unit: Unit;
  placeEn: string;
  placeIt?: string;
  placeFa: string;
}) {
  const placeIt = need.placeIt || need.placeEn;
  if (need.isSos) {
    return {
      en: `SOS: immediate help in ${need.placeEn}`,
      it: `SOS: aiuto immediato a ${placeIt}`,
      fa: `درخواست فوری: کمک فوری در ${need.placeFa}`,
    };
  }
  const unitEn = unitLabel(need.unit, need.quantityNeeded, "en");
  const unitIt = unitLabel(need.unit, need.quantityNeeded, "it");
  const unitFa = unitLabel(need.unit, need.quantityNeeded, "fa");
  return {
    en: `Need reported: ${need.quantityNeeded} ${unitEn} in ${need.placeEn}`,
    it: `Richiesta: ${need.quantityNeeded} ${unitIt} a ${placeIt}`,
    fa: `نیاز ثبت شد: ${formatNumber(need.quantityNeeded, "fa")} ${unitFa} در ${need.placeFa}`,
  };
}

export function claimEvent(input: {
  name: string;
  quantity: number;
  unit: Unit;
  placeEn: string;
  placeIt?: string;
  placeFa: string;
}) {
  const unitEn = unitLabel(input.unit, input.quantity, "en");
  const unitIt = unitLabel(input.unit, input.quantity, "it");
  const unitFa = unitLabel(input.unit, input.quantity, "fa");
  const placeIt = input.placeIt || input.placeEn;
  return {
    en: `${input.name} is bringing ${input.quantity} ${unitEn} to ${input.placeEn}`,
    it: `${input.name} porta ${input.quantity} ${unitIt} a ${placeIt}`,
    fa: `${input.name} ${formatNumber(input.quantity, "fa")} ${unitFa} به ${input.placeFa} می‌برد`,
  };
}

export function deliverEvent(input: {
  quantity: number;
  unit: Unit;
  placeEn: string;
  placeIt?: string;
  placeFa: string;
}) {
  const unitEn = unitLabel(input.unit, input.quantity, "en");
  const unitIt = unitLabel(input.unit, input.quantity, "it");
  const unitFa = unitLabel(input.unit, input.quantity, "fa");
  const placeIt = input.placeIt || input.placeEn;
  return {
    en: `${input.quantity} ${unitEn} delivered in ${input.placeEn}`,
    it: `${input.quantity} ${unitIt} consegnati a ${placeIt}`,
    fa: `${formatNumber(input.quantity, "fa")} ${unitFa} در ${input.placeFa} تحویل شد`,
  };
}

export function confirmEvent(input: { name: string | null; placeEn: string; placeIt?: string; placeFa: string }) {
  const placeIt = input.placeIt || input.placeEn;
  if (input.name) {
    return {
      en: `${input.name} confirmed the need in ${input.placeEn}`,
      it: `${input.name} ha confermato il bisogno a ${placeIt}`,
      fa: `${input.name} نیاز در ${input.placeFa} را تأیید کرد`,
    };
  }
  return {
    en: `Someone confirmed the need in ${input.placeEn}`,
    it: `Qualcuno ha confermato il bisogno a ${placeIt}`,
    fa: `یک نفر نیاز در ${input.placeFa} را تأیید کرد`,
  };
}
