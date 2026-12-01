import { haversineKm } from "./format";
import type { NeedStatus, SortKey, Urgency } from "./types";

type Rankable = {
  urgency: Urgency;
  isSos: boolean;
  quantityDelivered: number;
  quantityNeeded: number;
  quantityClaimed: number;
  lat: number;
  lng: number;
  createdAt: string;
};

export function urgencyRank(need: { urgency: Urgency; isSos: boolean }) {
  if (need.isSos) return -1;
  const table: Record<Urgency, number> = { critical: 0, high: 1, medium: 2, low: 3 };
  return table[need.urgency];
}

export function coverageRatio(need: { quantityDelivered: number; quantityNeeded: number }) {
  if (need.quantityNeeded <= 0) return 1;
  return need.quantityDelivered / need.quantityNeeded;
}

export function remainingOf(need: {
  quantityNeeded: number;
  quantityDelivered: number;
  quantityClaimed: number;
}) {
  return Math.max(0, need.quantityNeeded - need.quantityDelivered - need.quantityClaimed);
}

export function needStatus(need: { quantityNeeded: number; quantityDelivered: number }): NeedStatus {
  if (need.quantityNeeded > 0 && need.quantityDelivered >= need.quantityNeeded) return "fulfilled";
  if (need.quantityDelivered > 0) return "partial";
  return "open";
}

export function sortNeeds<T extends Rankable>(
  needs: T[],
  sort: SortKey,
  origin: { lat: number; lng: number } | null,
) {
  const copy = [...needs];
  copy.sort((a, b) => {
    if (sort !== "distance") {
      const fulfilledA = needStatus(a) === "fulfilled" ? 1 : 0;
      const fulfilledB = needStatus(b) === "fulfilled" ? 1 : 0;
      if (fulfilledA !== fulfilledB) return fulfilledA - fulfilledB;
    }
    if (sort === "distance" && origin) {
      const distanceA = haversineKm(origin.lat, origin.lng, a.lat, a.lng);
      const distanceB = haversineKm(origin.lat, origin.lng, b.lat, b.lng);
      if (distanceA !== distanceB) return distanceA - distanceB;
    }
    if (sort === "least") {
      const coverA = coverageRatio(a);
      const coverB = coverageRatio(b);
      if (coverA !== coverB) return coverA - coverB;
    }
    const rankA = urgencyRank(a);
    const rankB = urgencyRank(b);
    if (rankA !== rankB) return rankA - rankB;
    return a.createdAt < b.createdAt ? 1 : -1;
  });
  return copy;
}
