"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
  Polyline,
} from "react-leaflet";
import L from "leaflet";
import { renderToString } from "react-dom/server";
import { Bus } from "lucide-react";

/* ── Fix Leaflet default icon paths (webpack breaks them) ── */
if (typeof window !== "undefined") {
  delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)
    ._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl:
      "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  });
}

/* ── Custom Bus Icon ── */
const createBusIcon = () => {
  const iconHtml = renderToString(
    <div
      style={{
        backgroundColor: "#10B981",
        borderRadius: "50%",
        width: "36px",
        height: "36px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "white",
        border: "2px solid #020617",
        boxShadow: "0 0 15px rgba(16, 185, 129, 0.6)",
        position: 'relative'
      }}
    >
      <div 
        style={{
          position: 'absolute',
          top: -2,
          left: -2,
          right: -2,
          bottom: -2,
          borderRadius: '50%',
          border: '1px solid rgba(16, 185, 129, 0.4)',
          animation: 'neonPulse 2s infinite'
        }}
      />
      <Bus size={22} />
    </div>
  );

  return L.divIcon({
    html: iconHtml,
    className: "custom-bus-icon",
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
};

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
  order?: number;
}

interface MapProps {
  busMarkers?: BusMarker[];
  stops?: Stop[];
  center?: [number, number];
  zoom?: number;
}

/* ── Route Line following roads (OSRM) ── */
function RouteLine({ stops }: { stops: Stop[] }) {
  const [routeCoords, setRouteCoords] = useState<L.LatLngExpression[]>([]);

  useEffect(() => {
    if (stops.length < 2) return;

    const fetchRoute = async () => {
      // Sort stops by order if available
      const sortedStops = [...stops].sort(
        (a, b) => (a.order || 0) - (b.order || 0)
      );
      const coordsString = sortedStops
        .map((s) => `${s.lng},${s.lat}`)
        .join(";");

      try {
        const response = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson`
        );
        const data = await response.json();

        if (data.routes && data.routes.length > 0) {
          const coordinates = data.routes[0].geometry.coordinates;
          const leafletCoords = coordinates.map(
            (c: [number, number]) => [c[1], c[0]] as L.LatLngExpression
          );
          setRouteCoords(leafletCoords);
        }
      } catch (error) {
        console.error("Failed to fetch route from OSRM:", error);
        // Fallback to straight lines if API fails
        setRouteCoords(sortedStops.map((s) => [s.lat, s.lng]));
      }
    };

    fetchRoute();
  }, [stops]);

  if (routeCoords.length === 0) return null;

  return (
    <Polyline
      positions={routeCoords}
      pathOptions={{
        color: "#3B82F6",
        weight: 5,
        opacity: 0.7,
        lineJoin: "round",
      }}
    />
  );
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
  const [busIcon, setBusIcon] = useState<L.DivIcon | null>(null);

  useEffect(() => {
    setBusIcon(createBusIcon());
  }, []);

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

      {/* Road route line */}
      <RouteLine stops={stops} />

      {/* Bus markers — custom bus icon */}
      {busIcon &&
        busMarkers.map((bus) => (
          <Marker
            key={bus.plate}
            position={[bus.lat, bus.lng]}
            icon={busIcon}
          >
            <Popup>
              <strong>{bus.plate}</strong>
              <br />
              {bus.speed.toFixed(0)} km/h
            </Popup>
          </Marker>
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
