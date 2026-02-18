"use client";

import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";

/* ── Fix Leaflet default icon paths (webpack breaks them) ── */
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)
  ._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

/* ── Types ── */
export interface BusMarker {
  plate: string;
  lat: number;
  lng: number;
  speed: number;
}

export interface Stop {
  name: string;
  lat: number;
  lng: number;
}

interface MapProps {
  busMarkers?: BusMarker[];
  stops?: Stop[];
  center?: [number, number];
  zoom?: number;
}

/* ── Auto-fit bounds to all markers ── */
function FitBounds({
  busMarkers,
  stops,
}: {
  busMarkers: BusMarker[];
  stops: Stop[];
}) {
  const map = useMap();

  useEffect(() => {
    const points: L.LatLngExpression[] = [
      ...busMarkers.map((b) => [b.lat, b.lng] as L.LatLngExpression),
      ...stops.map((s) => [s.lat, s.lng] as L.LatLngExpression),
    ];

    if (points.length > 0) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    }
  }, [map, busMarkers, stops]);

  return null;
}

/* ── Main Map Component ── */
export default function Map({
  busMarkers = [],
  stops = [],
  center = [-1.9403, 29.8739],
  zoom = 13,
}: MapProps) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      scrollWheelZoom={true}
      style={{ width: "100%", height: "100%" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {/* Bus markers — green circles */}
      {busMarkers.map((bus) => (
        <CircleMarker
          key={bus.plate}
          center={[bus.lat, bus.lng]}
          radius={10}
          pathOptions={{
            color: "#059669",
            fillColor: "#10B981",
            fillOpacity: 0.9,
            weight: 2,
          }}
        >
          <Popup>
            <strong>{bus.plate}</strong>
            <br />
            {bus.speed.toFixed(0)} km/h
          </Popup>
        </CircleMarker>
      ))}

      {/* Stop markers — default pin icons */}
      {stops.map((stop) => (
        <Marker key={stop.name} position={[stop.lat, stop.lng]}>
          <Popup>{stop.name}</Popup>
        </Marker>
      ))}

      <FitBounds busMarkers={busMarkers} stops={stops} />
    </MapContainer>
  );
}
