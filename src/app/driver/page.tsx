"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { useAuth } from "../providers";
import { useRouter } from "next/navigation";
import {
  Bus,
  Play,
  Square,
  Navigation,
  Wifi,
  WifiOff,
  LogOut,
  MapPin,
  Gauge,
  User,
  Activity,
} from "lucide-react";

export default function DriverPage() {
  const { user, logout, isLoading } = useAuth();
  const router = useRouter();
  const [selectedBus, setSelectedBus] = useState("");
  const [selectedRoute, setSelectedRoute] = useState("");
  const [isStarting, setIsStarting] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [gpsError, setGpsError] = useState("");
  const [isOnline, setIsOnline] = useState(true);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [locationCount, setLocationCount] = useState(0);
  const [locationPulse, setLocationPulse] = useState(false);
  const watchIdRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastPositionRef = useRef<{ lat: number; lng: number; speed: number; heading: number } | null>(null);

  const buses = useQuery(api.buses.list);
  const routes = useQuery(api.routes.list);
  const activeTrip = useQuery(
    api.trips.getActiveTripForDriver,
    user ? { driverId: user.id as Id<"users"> } : "skip"
  );

  const startTrip = useMutation(api.trips.startTrip);
  const endTrip = useMutation(api.trips.endTrip);
  const updateLocation = useMutation(api.trips.updateLocation);

  // Check online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    setIsOnline(navigator.onLine);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Redirect if not driver
  useEffect(() => {
    if (!isLoading && (!user || user.role !== "driver")) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  // GPS tracking for active trip
  const sendLocation = useCallback(async () => {
    if (!activeTrip || !lastPositionRef.current) return;
    try {
      setLocationPulse(true);
      setTimeout(() => setLocationPulse(false), 800);
      
      await updateLocation({
        tripId: activeTrip._id,
        lat: lastPositionRef.current.lat,
        lng: lastPositionRef.current.lng,
        speed: lastPositionRef.current.speed,
        heading: lastPositionRef.current.heading,
      });
      setLocationCount((c) => c + 1);
    } catch {
      // Silently fail — will retry next interval
    }
  }, [activeTrip, updateLocation]);

  useEffect(() => {
    if (!activeTrip) {
      // Clean up if trip ended
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Start watching position
    if (watchIdRef.current === null && "geolocation" in navigator) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          lastPositionRef.current = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            speed: (pos.coords.speed || 0) * 3.6, // m/s to km/h
            heading: pos.coords.heading || 0,
          };
          setCurrentSpeed((pos.coords.speed || 0) * 3.6);
          setGpsError("");
        },
        (err) => {
          setGpsError(
            err.code === 1
              ? "LOCATION PERMISSION DENIED. PLEASE ENABLE GPS."
              : "UNABLE TO GET LOCATION. CHECK GPS SETTINGS."
          );
        },
        {
          enableHighAccuracy: true,
          maximumAge: 5000,
          timeout: 10000,
        }
      );
    }

    // Send location every 10 seconds
    if (!intervalRef.current) {
      intervalRef.current = setInterval(sendLocation, 10000);
      // Also send immediately
      sendLocation();
    }

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [activeTrip, sendLocation]);

  const handleStartTrip = async () => {
    if (!selectedBus || !selectedRoute || !user) return;
    setIsStarting(true);
    try {
      await startTrip({
        busId: selectedBus as Id<"buses">,
        driverId: user.id as Id<"users">,
        routeId: selectedRoute as Id<"routes">,
      });
      setLocationCount(0);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to start trip");
    } finally {
      setIsStarting(false);
    }
  };

  const handleEndTrip = async () => {
    if (!activeTrip) return;
    setIsStopping(true);
    try {
      await endTrip({ tripId: activeTrip._id });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to end trip");
    } finally {
      setIsStopping(false);
    }
  };

  if (isLoading || !user) {
    return (
      <div className="page" style={{ paddingTop: 40 }}>
        <div className="skeleton" style={{ height: 400, borderRadius: '24px' }} />
      </div>
    );
  }

  // Active trip — driving mode
  if (activeTrip) {
    return (
      <div className="fade-in" style={{ minHeight: '100dvh', background: '#020617', color: 'var(--text)' }}>
        {/* Connection status */}
        <div style={{ 
          background: isOnline ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', 
          color: isOnline ? 'var(--primary)' : 'var(--danger)',
          padding: '8px 16px',
          fontSize: 10,
          fontWeight: 800,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          letterSpacing: '1px',
          borderBottom: '1px solid var(--border)'
        }}>
          {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
          {isOnline ? "UPLINK SECURE" : "DISCONNECT DETECTED — QUEUING DATA"}
        </div>

        <div style={{ padding: 24, paddingBottom: 100 }}>
          <div className="glass-card" style={{ padding: 24, marginBottom: 24, textAlign: 'center' }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '2px' }}>
              CURRENT CORRIDOR
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, fontFamily: 'var(--font-orbitron)', marginBottom: 4 }}>
              {activeTrip.route?.name?.toUpperCase()}
            </div>
            <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 700 }}>
              UNIT: {activeTrip.bus?.plate}
            </div>
          </div>

          <div className="glass-card" style={{ 
            padding: 40, 
            marginBottom: 24, 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center',
            position: 'relative'
          }}>
             {gpsError ? (
               <div style={{ textAlign: 'center', color: 'var(--danger)' }}>
                 <WifiOff size={48} style={{ marginBottom: 16, opacity: 0.5 }} />
                 <p style={{ fontSize: 12, fontWeight: 800 }}>{gpsError}</p>
               </div>
             ) : (
               <>
                 <div style={{ 
                   width: 120, 
                   height: 120, 
                   borderRadius: '50%', 
                   border: '2px solid var(--border)',
                   display: 'flex',
                   flexDirection: 'column',
                   alignItems: 'center',
                   justifyContent: 'center',
                   position: 'relative'
                 }}>
                   <div className={`pulse-dot ${locationPulse ? 'active' : ''}`} style={{ 
                     position: 'absolute', 
                     width: '100%', 
                     height: '100%', 
                     borderRadius: '50%', 
                     background: 'var(--primary)', 
                     opacity: locationPulse ? 0.2 : 0,
                     transform: locationPulse ? 'scale(1.2)' : 'scale(1)',
                     transition: 'all 0.5s ease'
                   }} />
                   <div style={{ fontSize: 40, fontWeight: 800, fontFamily: 'var(--font-orbitron)', color: 'var(--primary)' }}>
                     {currentSpeed.toFixed(0)}
                   </div>
                   <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)' }}>KM/H</div>
                 </div>

                 <div style={{ marginTop: 32, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, width: '100%' }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 4 }}>TELEMETRY</div>
                      <div style={{ fontSize: 14, fontWeight: 800 }}>{locationCount} PKTS</div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 4 }}>FREQUENCY</div>
                      <div style={{ fontSize: 14, fontWeight: 800 }}>10 SEC</div>
                    </div>
                 </div>
               </>
             )}
          </div>

          <div className="glass-card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 16, letterSpacing: '1px' }}>SYSTEM STATUS</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="badge badge-active">SYNCED</div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>
                LAST BROADCAST: {new Date().toLocaleTimeString()}
              </div>
            </div>
          </div>
        </div>

        <div style={{ 
          position: 'fixed', 
          bottom: 0, 
          left: 0, 
          right: 0, 
          padding: 24, 
          background: 'rgba(2, 6, 23, 0.8)', 
          backdropFilter: 'blur(10px)',
          borderTop: '1px solid var(--border)'
        }}>
          <button
            onClick={handleEndTrip}
            disabled={isStopping}
            className="btn btn-secondary"
            style={{ 
              width: '100%', 
              height: 54, 
              borderRadius: '14px', 
              color: 'var(--danger)', 
              border: '1px solid rgba(239, 68, 68, 0.2)',
              fontWeight: 800,
              fontSize: 14,
              letterSpacing: '1px'
            }}
          >
            <Square size={18} />
            {isStopping ? "TERMINATING..." : "TERMINATE MISSION"}
          </button>
        </div>
      </div>
    );
  }

  // Trip selection screen
  return (
    <div className="fade-in">
      <header className="header glass-header">
        <div className="header-title">
          <Activity size={20} className="text-primary" />
          <span>PILOT TERMINAL</span>
        </div>
        <button
          onClick={() => {
            logout();
            router.push("/login");
          }}
          className="btn btn-secondary"
          style={{ padding: "6px 12px", minHeight: "36px", fontSize: 11, borderRadius: '10px' }}
        >
          <LogOut size={14} />
          LOGOUT
        </button>
      </header>

      <div className="page">
        <div className="glass-card" style={{ padding: 20, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ 
            width: 48, 
            height: 48, 
            borderRadius: '12px', 
            background: 'var(--primary)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            boxShadow: '0 0 15px var(--primary-glow)'
          }}>
            <User size={24} color="#020617" />
          </div>
          <div>
            <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '1px' }}>OPERATOR</div>
            <div style={{ fontSize: 16, fontWeight: 800, fontFamily: 'var(--font-orbitron)' }}>{user.name.toUpperCase()}</div>
          </div>
        </div>

        <div className="glass-card" style={{ padding: 24 }}>
          <h3 style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 24, letterSpacing: '1px' }}>INITIALIZE MISSION</h3>
          
          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>ASSIGNED ROUTE</label>
            <select
              className="input"
              value={selectedRoute}
              onChange={(e) => setSelectedRoute(e.target.value)}
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '12px', padding: '12px', width: '100%', appearance: 'none' }}
            >
              <option value="">SELECT CORRIDOR...</option>
              {routes?.filter(r => r.isActive).map((r) => (
                <option key={r._id} value={r._id}>{r.name.toUpperCase()}</option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: 32 }}>
            <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>HARDWARE UNIT</label>
            <select
              className="input"
              value={selectedBus}
              onChange={(e) => setSelectedBus(e.target.value)}
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '12px', padding: '12px', width: '100%', appearance: 'none' }}
            >
              <option value="">SELECT SHUTTLE...</option>
              {buses?.filter(b => b.status !== "maintenance").map((b) => (
                <option key={b._id} value={b._id}>{b.plate.toUpperCase()} - {b.model?.toUpperCase()}</option>
              ))}
            </select>
          </div>

          <button
            onClick={handleStartTrip}
            disabled={!selectedBus || !selectedRoute || isStarting}
            className="btn btn-primary"
            style={{ width: '100%', height: 54, borderRadius: '14px', fontSize: 14, fontWeight: 800, letterSpacing: '1px' }}
          >
            {isStarting ? "INITIALIZING..." : "INITIALIZE CONNECTION"}
          </button>
        </div>

        <div style={{ 
          marginTop: 24, 
          padding: 16, 
          borderRadius: '16px', 
          background: 'rgba(16, 185, 129, 0.05)', 
          border: '1px solid rgba(16, 185, 129, 0.1)',
          display: 'flex',
          gap: 12,
          alignItems: 'center'
        }}>
          <Wifi size={18} className="text-primary" />
          <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, margin: 0 }}>
            ENSURE GPS PRIVACY SETTINGS ALLOW PERSISTENT BACKGROUND GEOLOCATION BROADCASTING.
          </p>
        </div>
      </div>
    </div>
  );
}
