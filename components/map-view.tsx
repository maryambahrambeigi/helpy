"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { LocateFixed } from "lucide-react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import { MarkerClusterGroup } from "leaflet.markercluster";
import L from "leaflet";
import { pinSvg } from "@/components/fill-pin";
import { ITALY_CENTER } from "@/lib/geo";
import { useHelpy } from "@/components/helpy-context";
import type { Need } from "@/lib/types";
import "leaflet/dist/leaflet.css";

type Props = {
  needs: Need[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
  focusId?: string | null;
};

export default function MapView({ needs, selectedId, onSelect, focusId }: Props) {
  const { t } = useHelpy();
  const [map, setMap] = useState<L.Map | null>(null);
  return (
    <div className="relative h-full">
      <MapContainer
        center={[ITALY_CENTER.lat, ITALY_CENTER.lng]}
        zoom={ITALY_CENTER.zoom}
        className="h-full w-full"
        zoomControl
        attributionControl
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapBridge onMap={setMap} />
        <Pins needs={needs} selectedId={selectedId ?? null} onSelect={onSelect} focusId={focusId ?? null} />
      </MapContainer>
      <LocateButton map={map} />
      <div className="pointer-events-none absolute start-14 end-14 top-3 z-[500] flex justify-center">
        <div className="pointer-events-auto max-w-full rounded-full bg-card px-3 py-1.5 text-center text-[11px] font-semibold text-card-foreground shadow">
          {t("legend")}
          <span className="mt-0.5 block font-medium text-muted-foreground">{t("clusterHint")}</span>
        </div>
      </div>
      <p className="pointer-events-none absolute bottom-1 start-1 z-[500] rounded bg-white/80 px-1 text-[10px]">{t("mapData")}</p>
    </div>
  );
}

function MapBridge({ onMap }: { onMap: (map: L.Map) => void }) {
  const map = useMap();
  useEffect(() => {
    onMap(map);
  }, [map, onMap]);
  return null;
}

function LocateButton({ map }: { map: L.Map | null }) {
  const { t } = useHelpy();
  const dot = useRef<L.CircleMarker | null>(null);
  return (
    <button
      type="button"
      className="absolute end-3 top-24 z-[500] grid size-11 place-items-center rounded-full bg-card text-card-foreground shadow"
      aria-label={t("locate")}
      onClick={() => {
        if (!map) return;
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const latlng = L.latLng(position.coords.latitude, position.coords.longitude);
            map.flyTo(latlng, 13);
            dot.current?.remove();
            dot.current = L.circleMarker(latlng, {
              radius: 8,
              color: "#2563eb",
              fillColor: "#60a5fa",
              fillOpacity: 0.9,
            }).addTo(map);
          },
          () => undefined,
          { enableHighAccuracy: true, timeout: 8000 },
        );
      }}
    >
      <LocateFixed className="size-5" />
    </button>
  );
}

function Pins({
  needs,
  selectedId,
  onSelect,
  focusId,
}: {
  needs: Need[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  focusId: string | null;
}) {
  const map = useMap();
  const { fmt, lang } = useHelpy();
  const fitted = useRef(false);
  const focused = useRef<string | null>(null);
  const signature = useMemo(
    () =>
      needs
        .map(
          (need) =>
            `${need.id}:${need.quantityDelivered}:${need.quantityNeeded}:${need.urgency}:${need.isSos ? 1 : 0}:${selectedId === need.id ? 1 : 0}:${lang}`,
        )
        .join("|"),
    [needs, selectedId, lang],
  );

  useEffect(() => {
    const meta = new Map<L.Marker, Need>();
    const group = new MarkerClusterGroup({
      maxClusterRadius: 56,
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      disableClusteringAtZoom: 13,
      iconCreateFunction(cluster) {
        const children = cluster.getAllChildMarkers() as L.Marker[];
        const alert = children.some((marker) => {
          const need = meta.get(marker);
          return need?.isSos || need?.urgency === "critical";
        });
        const count = cluster.getChildCount();
        return L.divIcon({
          className: "helpy-divicon",
          html: `<div class="helpy-cluster">${count}${alert ? '<span class="helpy-cluster-dot"></span>' : ""}</div>`,
          iconSize: [46, 46],
          iconAnchor: [23, 23],
        });
      },
    });

    needs.forEach((need) => {
      const icon = L.divIcon({
        className: "helpy-divicon",
        html: `<div class="helpy-pin${need.isSos ? " is-sos" : ""}">${pinSvg({
          delivered: need.quantityDelivered,
          needed: need.quantityNeeded,
          urgency: need.urgency,
          sos: need.isSos,
          selected: need.id === selectedId,
          label: need.isSos ? "SOS" : `${fmt(need.quantityDelivered)}/${fmt(need.quantityNeeded)}`,
          clipId: `m-${need.id.replace(/[^a-zA-Z0-9_-]/g, "")}`,
        })}</div>`,
        iconSize: [56, 64],
        iconAnchor: [28, 60],
      });
      const marker = L.marker([need.lat, need.lng], {
        icon,
        zIndexOffset: need.isSos ? 800 : 0,
        alt: need.placeEn,
      });
      meta.set(marker, need);
      marker.on("click", () => onSelect(need.id));
      group.addLayer(marker);
    });
    map.addLayer(group as unknown as L.Layer);

    if (focusId && focused.current !== focusId) {
      const target = needs.find((need) => need.id === focusId);
      if (target) {
        map.flyTo([target.lat, target.lng], 14, { duration: 0.5 });
        focused.current = focusId;
        fitted.current = true;
      }
    } else if (!fitted.current && needs.length > 0) {
      const bounds = L.latLngBounds(needs.map((need) => [need.lat, need.lng] as [number, number]));
      map.fitBounds(bounds, { paddingTopLeft: [24, 78], paddingBottomRight: [24, 36], maxZoom: 11 });
      fitted.current = true;
    }

    return () => {
      map.removeLayer(group as unknown as L.Layer);
    };
    // `signature` already includes the fields that should rebuild pins.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, signature, onSelect, focusId]);

  return null;
}
