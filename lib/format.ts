import type { Lang } from "./types";

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function formatNumber(value: number, lang: Lang) {
  const text = Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
  if (lang !== "fa") return text;
  return text.replace(/\d/g, (digit) => FA_DIGITS[Number(digit)] ?? digit);
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function formatDistance(km: number, lang: Lang) {
  if (km < 1) {
    const meters = Math.max(1, Math.round(km * 1000));
    return lang === "fa" ? `${formatNumber(meters, lang)} متر` : `${meters} m`;
  }
  const rounded = km < 10 ? Math.round(km * 10) / 10 : Math.round(km);
  return lang === "fa" ? `${formatNumber(rounded, lang)} کیلومتر` : `${rounded} km`;
}

export function timeAgo(iso: string, lang: Lang) {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 45) return lang === "fa" ? "همین حالا" : "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return lang === "fa" ? `${formatNumber(minutes, lang)} دقیقه پیش` : `${minutes}m ago`;
  }
  const hours = Math.round(minutes / 60);
  if (hours < 36) {
    return lang === "fa" ? `${formatNumber(hours, lang)} ساعت پیش` : `${hours}h ago`;
  }
  const days = Math.round(hours / 24);
  return lang === "fa" ? `${formatNumber(days, lang)} روز پیش` : `${days}d ago`;
}

export function urgencyColor(urgency: string, sos = false) {
  if (sos) return "#E30613";
  if (urgency === "critical") return "#E30613";
  if (urgency === "high") return "#F5820B";
  if (urgency === "medium") return "#E6B000";
  return "#C9A227";
}
