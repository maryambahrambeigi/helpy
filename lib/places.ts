import { haversineKm } from "./format";

export type Place = {
  id: string;
  en: string;
  fa: string;
  lat: number;
  lng: number;
};

/** Towns and villages in Kermanshah province. Coordinates from OpenStreetMap. */
export const PLACES: Place[] = [
  { id: "kuik", en: "Kuik", fa: "کوئیک", lat: 34.56139, lng: 45.86194 },
  { id: "ezgeleh", en: "Ezgeleh", fa: "ازگله", lat: 34.8322142, lng: 45.8424966 },
  { id: "sarpol", en: "Sarpol-e Zahab", fa: "سرپل ذهاب", lat: 34.4607687, lng: 45.863763 },
  { id: "qasr", en: "Qasr-e Shirin", fa: "قصر شیرین", lat: 34.515594, lng: 45.5800155 },
  { id: "banzardeh", en: "Ban Zardeh", fa: "بان‌زره", lat: 34.543397, lng: 45.953495 },
  { id: "tazehabad", en: "Tazehabad", fa: "تازه‌آباد", lat: 34.7390185, lng: 46.1495838 },
  { id: "rijab", en: "Rijab", fa: "ریجاب", lat: 34.469818, lng: 45.988165 },
  { id: "zardeh", en: "Zardeh", fa: "زرده", lat: 34.2765208, lng: 46.2637312 },
  { id: "gilan", en: "Gilan-e Gharb", fa: "گیلانغرب", lat: 34.1411088, lng: 45.9140759 },
  { id: "eslamabad", en: "Eslamabad-e Gharb", fa: "اسلام‌آباد غرب", lat: 34.1132923, lng: 46.5257463 },
  { id: "javanrud", en: "Javanrud", fa: "جوانرود", lat: 34.808461, lng: 46.4930805 },
  { id: "paveh", en: "Paveh", fa: "پاوه", lat: 35.0458307, lng: 46.3622191 },
  { id: "ravansar", en: "Ravansar", fa: "روانسر", lat: 34.7161309, lng: 46.6508369 },
  { id: "sumar", en: "Sumar", fa: "سومار", lat: 33.8862053, lng: 45.6388242 },
];

const QUICK_IDS = ["kuik", "ezgeleh", "sarpol", "qasr", "banzardeh", "tazehabad", "rijab", "sumar", "zardeh", "gilan"];

export const QUICK_PLACES = QUICK_IDS.map((id) => PLACES.find((place) => place.id === id)!);

export function nearestPlace(lat: number, lng: number, maxKm = 15) {
  let best: { place: Place; km: number } | null = null;
  for (const place of PLACES) {
    const km = haversineKm(lat, lng, place.lat, place.lng);
    if (!best || km < best.km) best = { place, km };
  }
  if (!best || best.km > maxKm) return null;
  return best;
}

export function describePoint(lat: number, lng: number) {
  const near = nearestPlace(lat, lng, 18);
  if (!near) {
    return { placeEn: "Dropped pin", placeFa: "نقطهٔ انتخاب‌شده" };
  }
  if (near.km <= 1.6) {
    return { placeEn: near.place.en, placeFa: near.place.fa };
  }
  return { placeEn: `Near ${near.place.en}`, placeFa: `نزدیک ${near.place.fa}` };
}
