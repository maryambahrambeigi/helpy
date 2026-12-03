import { haversineKm } from "./format";

export type Place = {
  id: string;
  en: string;
  it: string;
  fa: string;
  lat: number;
  lng: number;
};

/** Towns around the 2016 central Italy earthquakes. Coordinates from OpenStreetMap. */
export const PLACES: Place[] = [
  { id: "amatrice", en: "Amatrice", it: "Amatrice", fa: "آماتریچه", lat: 42.6286, lng: 13.2906 },
  { id: "accumoli", en: "Accumoli", it: "Accumoli", fa: "آکومولی", lat: 42.6947, lng: 13.2478 },
  { id: "norcia", en: "Norcia", it: "Norcia", fa: "نورچا", lat: 42.7931, lng: 13.0964 },
  { id: "arquata", en: "Arquata del Tronto", it: "Arquata del Tronto", fa: "آرکواتا دل ترونتو", lat: 42.7725, lng: 13.2964 },
  { id: "pescara", en: "Pescara del Tronto", it: "Pescara del Tronto", fa: "پسکارا دل ترونتو", lat: 42.7508, lng: 13.2708 },
  { id: "castelluccio", en: "Castelluccio", it: "Castelluccio", fa: "کاستلوچو", lat: 42.8286, lng: 13.2056 },
  { id: "campotosto", en: "Campotosto", it: "Campotosto", fa: "کامپوتوستو", lat: 42.5589, lng: 13.3681 },
  { id: "cittareale", en: "Cittareale", it: "Cittareale", fa: "چیتارئاله", lat: 42.6167, lng: 13.1572 },
  { id: "montereale", en: "Montereale", it: "Montereale", fa: "مونترئاله", lat: 42.5236, lng: 13.2458 },
  { id: "posta", en: "Posta", it: "Posta", fa: "پوستا", lat: 42.5267, lng: 13.0978 },
];

const QUICK_IDS = ["amatrice", "accumoli", "norcia", "arquata", "pescara", "castelluccio", "campotosto", "cittareale"];

export const QUICK_PLACES = QUICK_IDS.map((id) => PLACES.find((place) => place.id === id)!);

export function nearestPlace(lat: number, lng: number, maxKm = 18) {
  let best: { place: Place; km: number } | null = null;
  for (const place of PLACES) {
    const km = haversineKm(lat, lng, place.lat, place.lng);
    if (!best || km < best.km) best = { place, km };
  }
  if (!best || best.km > maxKm) return null;
  return best;
}

export function describePoint(lat: number, lng: number) {
  const near = nearestPlace(lat, lng, 22);
  if (!near) {
    return { placeEn: "Dropped pin", placeIt: "Punto scelto", placeFa: "نقطهٔ انتخاب‌شده" };
  }
  if (near.km <= 1.6) {
    return { placeEn: near.place.en, placeIt: near.place.it, placeFa: near.place.fa };
  }
  return {
    placeEn: `Near ${near.place.en}`,
    placeIt: `Vicino a ${near.place.it}`,
    placeFa: `نزدیک ${near.place.fa}`,
  };
}

export function placeLabel(place: { en: string; it: string; fa: string }, lang: "en" | "it" | "fa") {
  if (lang === "fa") return place.fa;
  if (lang === "it") return place.it;
  return place.en;
}
