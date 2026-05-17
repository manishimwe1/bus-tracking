"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import Link from "next/link";
import { Bus, MapPin, Clock, ChevronRight, Activity, Navigation } from "lucide-react";

export default function HomePage() {
  const routes = useQuery(api.routes.list);
  const activeTrips = useQuery(api.trips.getActiveTrips);

  const activeBusCountForRoute = (routeId: string) => {
    if (!activeTrips) return 0;
    return activeTrips.filter((t) => t.routeId === routeId).length;
  };

  return (
    <div className="fade-in">
      {/* Header */}
      <header className="header glass-header">
        <div className="header-title">
          <Navigation size={24} className="text-primary" />
          <span>SAFARIBUS</span>
        </div>
        <Link href="/login" className="btn btn-secondary" style={{ padding: "6px 14px", minHeight: "36px", fontSize: "12px", borderRadius: "12px" }}>
          PORTAL
        </Link>
      </header>

      <div className="page">
        {/* Hero Section */}
        <section style={{ marginBottom: 32, marginTop: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
             <Activity size={16} className="text-primary" />
             <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)', letterSpacing: '1px' }}>SYSTEM ONLINE</span>
          </div>
          <h1 style={{ fontFamily: 'var(--font-orbitron)', fontSize: 32, fontWeight: 800, marginBottom: 8, lineHeight: 1.1 }}>
            NEURAL <span className="text-primary">TRANSIT</span>
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: 16, fontWeight: 500 }}>
            Real-time synchronization with Rwanda's bus network.
          </p>
        </section>

        {/* Dynamic Stats Grid */}
        {activeTrips && (
          <div style={{ display: "grid", gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 40 }}>
            <div className="glass-card cyber-stat">
              <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 4 }}>LIVE BUSES</span>
              <div style={{ fontSize: 32, fontWeight: 800, color: "var(--primary)", fontFamily: 'var(--font-orbitron)' }}>
                {activeTrips.length.toString().padStart(2, '0')}
              </div>
            </div>
            <div className="glass-card cyber-stat">
              <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 4 }}>ACTIVE ROUTES</span>
              <div style={{ fontSize: 32, fontWeight: 800, color: "var(--accent)", fontFamily: 'var(--font-orbitron)' }}>
                {(routes?.length || 0).toString().padStart(2, '0')}
              </div>
            </div>
          </div>
        )}

        {/* Routes Selection */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 20 }}>
          <h2 style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '1px' }}>
            SELECT CORRIDOR
          </h2>
        </div>

        {!routes ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton" style={{ height: 100, borderRadius: '16px' }} />
            ))}
          </div>
        ) : routes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '24px', border: '1px dashed var(--border)' }}>
            <MapPin size={48} style={{ margin: "0 auto 16px", color: 'var(--text-muted)', opacity: 0.5 }} />
            <p style={{ fontWeight: 600 }}>No neural links established</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {routes
              .filter((r) => r.isActive)
              .map((route) => {
                const busCount = activeBusCountForRoute(route._id);
                return (
                  <Link
                    key={route._id}
                    href={`/route/${route._id}`}
                    className="route-card"
                    style={{ '--route-color': route.color || "#10B981" } as any}
                  >
                    <div className="route-color-dot" style={{ background: route.color || "#10B981" }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4, letterSpacing: '-0.3px' }}>
                        {route.name}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 12, fontWeight: 600 }}>
                        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <MapPin size={12} className="text-primary" />
                          {route.stops.length} STOPS
                        </span>
                        {busCount > 0 && (
                          <span style={{ color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span className="pulse-dot" style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--primary)", display: "inline-block" }} />
                            {busCount} LIVE
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.05)', padding: 8, borderRadius: '12px' }}>
                      <ChevronRight size={18} style={{ color: "var(--text-muted)" }} />
                    </div>
                  </Link>
                );
              })}
          </div>
        )}

        {/* Footer Link */}
        <div style={{ marginTop: 40, textAlign: "center", padding: '20px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, color: "var(--text-muted)", fontSize: 11, fontWeight: 600 }}>
            <Clock size={12} className="text-accent" />
            <span>LAST SYNC: JUST NOW</span>
          </div>
        </div>
      </div>
    </div>
  );
}
