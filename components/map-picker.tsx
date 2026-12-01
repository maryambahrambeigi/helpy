"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function MapPicker({
  lat,
  lng,
  selected,
  onPick,
}: {
  lat: number;
  lng: number;
  selected: boolean;
  onPick: (lat: number, lng: number) => void;
}) {
  return (
    <MapContainer center={[lat, lng]} zoom={selected ? 12 : 9} className="helpy-picker w-full rounded-2xl" scrollWheelZoom={false}>
      <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Picker lat={lat} lng={lng} selected={selected} onPick={onPick} />
    </MapContainer>
  );
}

function Picker({
  lat,
  lng,
  selected,
  onPick,
}: {
  lat: number;
  lng: number;
  selected: boolean;
  onPick: (lat: number, lng: number) => void;
}) {
  const map = useMap();
  const icon = useMemo(
    () =>
      L.divIcon({
        className: "helpy-divicon",
        html: `<div style="width:18px;height:18px;border-radius:999px;background:#E30613;border:3px solid white;box-shadow:0 4px 10px rgba(0,0,0,.28)"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      }),
    [],
  );
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  useEffect(() => {
    if (!selected) return;
    map.flyTo([lat, lng], Math.max(map.getZoom(), 12), { duration: 0.35 });
  }, [lat, lng, map, selected]);
  if (!selected) return null;
  return <Marker position={[lat, lng]} icon={icon} />;
}
