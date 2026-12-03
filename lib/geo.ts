/** Stable public coordinate, about 280–500 m from the real point. */
export function fuzzCoordinate(lat: number, lng: number, id: string) {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const unsigned = hash >>> 0;
  const angle = (unsigned % 360) * (Math.PI / 180);
  const meters = 280 + ((unsigned >>> 8) % 220);
  const dLat = (meters * Math.cos(angle)) / 111_320;
  const cos = Math.cos((lat * Math.PI) / 180);
  const dLng = (meters * Math.sin(angle)) / (111_320 * (Math.abs(cos) < 0.2 ? 0.2 : cos));
  return {
    lat: Math.round((lat + dLat) * 1e6) / 1e6,
    lng: Math.round((lng + dLng) * 1e6) / 1e6,
    meters,
  };
}

export const ITALY_CENTER = { lat: 42.63, lng: 13.26, zoom: 9 };
