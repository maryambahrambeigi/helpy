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
  return quantity === 1 ? UNIT_EN[unit][0] : UNIT_EN[unit][1];
}

export function placeName(place: { placeEn: string; placeFa: string }, lang: Lang) {
  return lang === "fa" ? place.placeFa : place.placeEn;
}

export function noteText(note: { noteEn: string; noteFa: string }, lang: Lang) {
  if (lang === "fa" && note.noteFa.trim()) return note.noteFa;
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
    return lang === "fa" ? `درخواست فوری در ${place}` : `SOS in ${place}`;
  }
  const unit = unitLabel(need.unit, need.quantityNeeded, lang);
  if (lang === "fa") {
    return `نیاز به ${formatNumber(need.quantityNeeded, "fa")} ${unit} در ${place}`;
  }
  return `Need for ${need.quantityNeeded} ${unit} in ${place}`;
}

export function reportEvent(need: {
  isSos: boolean;
  quantityNeeded: number;
  unit: Unit;
  placeEn: string;
  placeFa: string;
}) {
  if (need.isSos) {
    return {
      en: `SOS: immediate help in ${need.placeEn}`,
      fa: `درخواست فوری: کمک فوری در ${need.placeFa}`,
    };
  }
  const unitEn = unitLabel(need.unit, need.quantityNeeded, "en");
  const unitFa = unitLabel(need.unit, need.quantityNeeded, "fa");
  return {
    en: `Need reported: ${need.quantityNeeded} ${unitEn} in ${need.placeEn}`,
    fa: `نیاز ثبت شد: ${formatNumber(need.quantityNeeded, "fa")} ${unitFa} در ${need.placeFa}`,
  };
}

export function claimEvent(input: {
  name: string;
  quantity: number;
  unit: Unit;
  placeEn: string;
  placeFa: string;
}) {
  const unitEn = unitLabel(input.unit, input.quantity, "en");
  const unitFa = unitLabel(input.unit, input.quantity, "fa");
  return {
    en: `${input.name} is bringing ${input.quantity} ${unitEn} to ${input.placeEn}`,
    fa: `${input.name} ${formatNumber(input.quantity, "fa")} ${unitFa} به ${input.placeFa} می‌برد`,
  };
}

export function deliverEvent(input: {
  quantity: number;
  unit: Unit;
  placeEn: string;
  placeFa: string;
}) {
  const unitEn = unitLabel(input.unit, input.quantity, "en");
  const unitFa = unitLabel(input.unit, input.quantity, "fa");
  return {
    en: `${input.quantity} ${unitEn} delivered in ${input.placeEn}`,
    fa: `${formatNumber(input.quantity, "fa")} ${unitFa} در ${input.placeFa} تحویل شد`,
  };
}

export function confirmEvent(input: { name: string | null; placeEn: string; placeFa: string }) {
  if (input.name) {
    return {
      en: `${input.name} confirmed the need in ${input.placeEn}`,
      fa: `${input.name} نیاز در ${input.placeFa} را تأیید کرد`,
    };
  }
  return {
    en: `Someone confirmed the need in ${input.placeEn}`,
    fa: `یک نفر نیاز در ${input.placeFa} را تأیید کرد`,
  };
}
