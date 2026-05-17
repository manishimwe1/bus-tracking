"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import Link from "next/link";
import dynamic from "next/dynamic";
import { use, useMemo } from "react";
import { ArrowLeft, Bus, MapPin, Clock, Navigation, ShieldCheck, Activity } from "lucide-react";

const Map = dynamic(() => import("../../components/Map"), { ssr: false });

// Haversine distance in km
function haversine(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Calculate ETA in minutes based on distance and speed
function calculateETA(
  busLat: number,
  busLng: number,
  stopLat: number,
  stopLng: number,
  speedKmh: number
): number {
  const distance = haversine(busLat, busLng, stopLat, stopLng);
  const avgSpeed = speedKmh > 0 ? speedKmh : 20; 
  return Math.round((distance / avgSpeed) * 60);
}

export default function RoutePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const route = useQuery(api.routes.get, { id: id as Id<"routes"> });
  const activeTrips = useQuery(api.trips.getActiveTripsForRoute, {
    routeId: id as Id<"routes">,
  });

  const busData = useMemo(() => {
    if (!activeTrips || !route) return [];
    return activeTrips
      .filter((t) => t.lastLat && t.lastLng)
      .map((trip) => {
        const stopETAs = route.stops.map((stop) => ({
          ...stop,
          eta: calculateETA(
            trip.lastLat!,
            trip.lastLng!,
            stop.lat,
            stop.lng,
            trip.lastSpeed || 20
          ),
          distance: haversine(trip.lastLat!, trip.lastLng!, stop.lat, stop.lng),
        }));

        const nearestStop = [...stopETAs].sort((a, b) => a.distance - b.distance)[0];

        return {
          tripId: trip._id,
          bus: trip.bus,
          lat: trip.lastLat!,
          lng: trip.lastLng!,
          speed: trip.lastSpeed || 0,
          heading: trip.lastHeading || 0,
          lastUpdate: trip.lastLocationTime,
          nearestStop,
          stopETAs,
        };
      });
  }, [activeTrips, route]);

  if (!route) {
    return (
      <div className="page">
        <div className="skeleton" style={{ height: 300, borderRadius: '24px', marginBottom: 20 }} />
        <div className="skeleton" style={{ height: 40, width: '60%', marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 200, borderRadius: '24px' }} />
      </div>
    );
  }

  return (
    <div className="fade-in">
      {/* Header */}
      <header className="header glass-header">
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            color: "var(--text)",
            textDecoration: "none",
            fontWeight: 700,
            fontSize: 13,
            letterSpacing: '0.5px'
          }}
        >
          <ArrowLeft size={18} className="text-primary" />
          TERMINAL
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
           <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)', boxShadow: '0 0 8px var(--primary)' }} />
           <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text)', letterSpacing: '1px' }}>FEED ACTIVE</span>
        </div>
      </header>

      <div className="page">
        {/* Route Info */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <h1 style={{ fontFamily: 'var(--font-orbitron)', fontSize: 24, fontWeight: 800 }}>{route.name.toUpperCase()}</h1>
          </div>
          {route.description && (
            <p style={{ color: "var(--text-muted)", fontSize: 14, fontWeight: 500 }}>
              {route.description}
            </p>
          )}
        </div>

        {/* Map visualization */}
        <div className="map-container map-container-full" style={{ marginBottom: 24, border: '1px solid var(--border)' }}>
          <Map
            busMarkers={busData.map((b) => ({
              plate: b.bus?.plate || "Bus",
              lat: b.lat,
              lng: b.lng,
              speed: b.speed,
            }))}
            stops={route.stops}
          />
        </div>

        {/* Active Transmissions (Buses) */}
        {busData.length > 0 ? (
          <div style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 16, letterSpacing: '1px' }}>
              ACTIVE SHUTTLES
            </h2>
            {busData.map((bus) => (
              <div key={bus.tripId} className="glass-card" style={{ padding: '16px', marginBottom: 12, position: 'relative', overflow: 'hidden' }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: 8, borderRadius: '10px' }}>
                      <Bus size={18} className="text-primary" />
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 15, fontFamily: 'var(--font-orbitron)' }}>
                        {bus.bus?.plate}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700 }}>{bus.bus?.model?.toUpperCase()}</div>
                    </div>
                  </div>
                  <div className="badge badge-active">
                    <span className="pulse-dot" style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--primary)", display: "inline-block" }} />
                    SYNCHRONIZED
                  </div>
                </div>

                {bus.nearestStop && (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '12px' }}>
                    <div>
                      <div style={{ fontSize: 10, color: "var(--text-muted)", marginBottom: 4, fontWeight: 700 }}>VECTORS TO NEXT NODE</div>
                      <div style={{ fontWeight: 600, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <MapPin size={14} className="text-primary" />
                        {bus.nearestStop.name}
                      </div>
                    </div>
                    <div className="eta-display">
                      <span className="eta-number">{bus.nearestStop.eta}</span>
                      <span className="eta-unit">min</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-card" style={{ textAlign: "center", padding: 32, marginBottom: 32, border: '1px dashed var(--border)' }}>
            <Activity size={32} style={{ margin: "0 auto 12px", color: 'var(--text-muted)', opacity: 0.3 }} />
            <p style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-muted)' }}>NO ACTIVE NEURAL LINKS</p>
          </div>
        )}

        {/* Node Infrastructure (Stops) */}
        <h2 style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 16, letterSpacing: '1px' }}>
          ROUTE INFRASTRUCTURE
        </h2>
        <div className="glass-card" style={{ padding: '8px 20px' }}>
          {route.stops
            .sort((a, b) => a.order - b.order)
            .map((stop, i) => {
              const isLast = i === route.stops.length - 1;

              // Get ETA from nearest bus
              let eta: number | null = null;
              if (busData.length > 0) {
                const closestBus = busData[0];
                const stopETA = closestBus.stopETAs.find(
                  (s) => s.name === stop.name
                );
                if (stopETA) eta = stopETA.eta;
              }

              return (
                <div key={i} style={{ display: 'flex', alignItems: 'stretch', gap: 20, padding: '16px 0' }}>
                  <div className="stop-timeline">
                    <div className={`stop-circle ${i === 0 ? "active" : ""}`} />
                    {!isLast && <div className="stop-line" />}
                  </div>
                  <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>{stop.name}</div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700 }}>
                        STOP NODE {stop.order.toString().padStart(2, '0')}
                      </div>
                    </div>
                    {eta !== null && eta > 0 && (
                      <div style={{ textAlign: 'right' }}>
                         <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--font-orbitron)' }}>
                           {eta}<span style={{ fontSize: 10, marginLeft: 2 }}>M</span>
                         </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
