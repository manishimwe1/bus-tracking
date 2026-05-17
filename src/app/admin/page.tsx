"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { useAuth } from "../providers";
import { useRouter } from "next/navigation";
import {
  Bus,
  MapPin,
  Users,
  Route as RouteIcon,
  Plus,
  Trash2,
  LogOut,
  Activity,
  X,
  Settings,
} from "lucide-react";

type Tab = "overview" | "routes" | "buses" | "drivers";

export default function AdminPage() {
  const { user, logout, isLoading } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [showModal, setShowModal] = useState<string | null>(null);

  // Queries
  const routes = useQuery(api.routes.list);
  const buses = useQuery(api.buses.list);
  const drivers = useQuery(api.auth.listDrivers);
  const users = useQuery(api.auth.listUsers);
  const activeTrips = useQuery(api.trips.getActiveTrips);

  // Mutations
  const createRoute = useMutation(api.routes.create);
  const removeRoute = useMutation(api.routes.remove);
  const createBus = useMutation(api.buses.create);
  const removeBus = useMutation(api.buses.remove);
  const createUser = useMutation(api.auth.createUser);
  const seedData = useMutation(api.seed.seedData);

  // Form states
  const [routeForm, setRouteForm] = useState({
    name: "",
    description: "",
    stops: [{ name: "", lat: "", lng: "", order: 1 }],
    color: "#10B981",
  });
  const [busForm, setBusForm] = useState({ plate: "", model: "", capacity: "" });
  const [driverForm, setDriverForm] = useState({
    username: "",
    password: "",
    name: "",
  });

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return (
      <div className="page page-wide" style={{ paddingTop: 40 }}>
        <div className="skeleton" style={{ height: 300, borderRadius: '24px' }} />
      </div>
    );
  }

  const handleSeed = async () => {
    try {
      const result = await seedData();
      alert(typeof result === "string" ? result : "Seed data created!");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Seeding failed");
    }
  };

  const handleCreateRoute = async () => {
    try {
      const stops = routeForm.stops
        .filter((s) => s.name && s.lat && s.lng)
        .map((s, i) => ({
          name: s.name,
          lat: parseFloat(s.lat),
          lng: parseFloat(s.lng),
          order: i + 1,
        }));

      if (!routeForm.name || stops.length < 2) {
        alert("Route needs a name and at least 2 stops");
        return;
      }

      await createRoute({
        name: routeForm.name,
        description: routeForm.description || undefined,
        stops,
        color: routeForm.color,
      });
      setShowModal(null);
      setRouteForm({
        name: "",
        description: "",
        stops: [{ name: "", lat: "", lng: "", order: 1 }],
        color: "#10B981",
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed");
    }
  };

  const handleCreateBus = async () => {
    try {
      if (!busForm.plate) {
        alert("Plate number is required");
        return;
      }
      await createBus({
        plate: busForm.plate,
        model: busForm.model || undefined,
        capacity: busForm.capacity ? parseInt(busForm.capacity) : undefined,
      });
      setShowModal(null);
      setBusForm({ plate: "", model: "", capacity: "" });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed");
    }
  };

  const handleCreateDriver = async () => {
    try {
      if (!driverForm.username || !driverForm.password || !driverForm.name) {
        alert("All fields are required");
        return;
      }
      await createUser({
        username: driverForm.username,
        password: driverForm.password,
        name: driverForm.name,
        role: "driver",
      });
      setShowModal(null);
      setDriverForm({ username: "", password: "", name: "" });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed");
    }
  };

  const addStopField = () => {
    setRouteForm({
      ...routeForm,
      stops: [
        ...routeForm.stops,
        { name: "", lat: "", lng: "", order: routeForm.stops.length + 1 },
      ],
    });
  };

  const updateStop = (index: number, field: string, value: string) => {
    const newStops = [...routeForm.stops];
    newStops[index] = { ...newStops[index], [field]: value };
    setRouteForm({ ...routeForm, stops: newStops });
  };

  const removeStop = (index: number) => {
    if (routeForm.stops.length <= 1) return;
    setRouteForm({
      ...routeForm,
      stops: routeForm.stops.filter((_, i) => i !== index),
    });
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "OVERVIEW", icon: <Activity size={14} /> },
    { id: "routes", label: "ROUTES", icon: <RouteIcon size={14} /> },
    { id: "buses", label: "BUSES", icon: <Bus size={14} /> },
    { id: "drivers", label: "DRIVERS", icon: <Users size={14} /> },
  ];

  return (
    <div className="fade-in">
      <header className="header glass-header">
        <div className="header-title">
          <Settings size={20} className="text-primary" />
          <span>ADMINISTRATOR</span>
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

      <div className="page page-wide">
        {/* Tab navigation */}
        <div style={{ display: "flex", background: 'rgba(255,255,255,0.03)', padding: 4, borderRadius: '14px', marginBottom: 28 }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                padding: '10px 4px',
                borderRadius: '12px',
                background: activeTab === tab.id ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
                color: activeTab === tab.id ? 'var(--primary)' : 'var(--text-muted)',
                border: 'none',
                fontWeight: 800,
                fontSize: 10,
                letterSpacing: '0.5px',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6
              }}
            >
              {tab.icon}
              <span className="hidden-mobile">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 16, marginBottom: 32 }}>
              <div className="glass-card" style={{ padding: 20, textAlign: 'center' }}>
                <div style={{ fontSize: 32, fontWeight: 800, color: "var(--primary)", fontFamily: 'var(--font-orbitron)' }}>
                  {(activeTrips?.length || 0).toString().padStart(2, '0')}
                </div>
                <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginTop: 4 }}>ACTIVE DATA-LINKS</div>
              </div>
              <div className="glass-card" style={{ padding: 20, textAlign: 'center' }}>
                <div style={{ fontSize: 32, fontWeight: 800, color: "var(--accent)", fontFamily: 'var(--font-orbitron)' }}>
                  {(buses?.length || 0).toString().padStart(2, '0')}
                </div>
                <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginTop: 4 }}>TOTAL SHUTTLES</div>
              </div>
              <div className="glass-card" style={{ padding: 20, textAlign: 'center' }}>
                <div style={{ fontSize: 32, fontWeight: 800, color: "var(--text)", fontFamily: 'var(--font-orbitron)' }}>
                   {(routes?.length || 0).toString().padStart(2, '0')}
                </div>
                <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginTop: 4 }}>ROUTES</div>
              </div>
              <div className="glass-card" style={{ padding: 20, textAlign: 'center' }}>
                <div style={{ fontSize: 32, fontWeight: 800, color: "var(--text)", fontFamily: 'var(--font-orbitron)' }}>
                   {(drivers?.length || 0).toString().padStart(2, '0')}
                </div>
                <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginTop: 4 }}>DRIVERS</div>
              </div>
            </div>

            {/* Seed button */}
            <button
              onClick={handleSeed}
              className="btn btn-secondary"
              style={{ width: '100%', marginBottom: 32, borderStyle: 'dashed', background: 'rgba(255,255,255,0.02)' }}
            >
              🌱 SYNC DEMO DATA REPOSITORY
            </button>

            {/* Active trips */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
               <h3 style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '1px' }}>
                 NEURAL ACTIVITY FEED
               </h3>
               <div className="badge badge-active">LIVE</div>
            </div>
            
            {activeTrips && activeTrips.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {activeTrips.map((trip) => (
                  <div key={trip._id} className="glass-card" style={{ padding: 16 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 15, fontFamily: 'var(--font-orbitron)', display: 'flex', alignItems: 'center', gap: 10 }}>
                          <Bus size={16} className="text-primary" />
                          {trip.bus?.plate}
                        </div>
                        <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700, marginTop: 4 }}>
                          {trip.route?.name?.toUpperCase()} • {trip.driver?.name?.toUpperCase()}
                        </div>
                      </div>
                      {trip.lastLat && (
                        <div style={{ textAlign: 'right' }}>
                           <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--font-orbitron)' }}>
                             {trip.lastSpeed?.toFixed(0) || 0}<span style={{ fontSize: 9, marginLeft: 2 }}>KM/H</span>
                           </div>
                           <div style={{ fontSize: 9, color: 'var(--text-muted)', fontWeight: 700 }}>VELOCITY</div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass-card" style={{ textAlign: 'center', padding: 40, border: '1px dashed var(--border)' }}>
                <Activity size={32} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: 12 }} />
                <p style={{ fontWeight: 800, fontSize: 12, color: 'var(--text-muted)' }}>STREAMING IDLE</p>
              </div>
            )}
          </>
        )}

        {/* Routes Tab */}
        {activeTab === "routes" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '1px' }}>MANAGED CORRIDORS</h3>
              <button
                className="btn btn-primary"
                style={{ padding: "6px 14px", minHeight: "36px", fontSize: 11, borderRadius: '10px' }}
                onClick={() => setShowModal("route")}
              >
                <Plus size={14} /> NEW ROUTE
              </button>
            </div>

            {routes && routes.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {routes.map((route) => (
                  <div key={route._id} className="glass-card" style={{ padding: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
                          <div
                            className="route-color-dot"
                            style={{ backgroundColor: route.color || "var(--primary)", boxShadow: `0 0 10px ${route.color || "var(--primary)"}` }}
                          />
                          <span style={{ fontWeight: 800, letterSpacing: '0.5px' }}>{route.name.toUpperCase()}</span>
                        </div>
                        <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700 }}>
                          {route.stops.length} NODES • {route.isActive ? "ONLINE" : "OFFLINE"}
                        </div>
                        <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 8, background: 'rgba(255,255,255,0.02)', padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                          {route.stops.map((s) => s.name).join(" → ")}
                        </div>
                      </div>
                      <button
                        onClick={() => removeRoute({ id: route._id })}
                        style={{ background: 'rgba(239, 68, 68, 0.1)', border: "none", cursor: "pointer", color: "var(--danger)", padding: 8, borderRadius: '10px' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass-card" style={{ textAlign: "center", padding: 40, border: '1px dashed var(--border)' }}>
                <RouteIcon size={32} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: 12 }} />
                <p style={{ fontWeight: 800, fontSize: 12, color: 'var(--text-muted)' }}>NO CORRIDORS MAPPED</p>
              </div>
            )}
          </>
        )}

        {/* Buses Tab */}
        {activeTab === "buses" && ( activeTab === "buses" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '1px' }}>HARDWARE INVENTORY</h3>
              <button
                className="btn btn-primary"
                style={{ padding: "6px 14px", minHeight: "36px", fontSize: 11, borderRadius: '10px' }}
                onClick={() => setShowModal("bus")}
              >
                <Plus size={14} /> REGISTER BUS
              </button>
            </div>

            {buses && buses.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {buses.map((bus) => (
                  <div key={bus._id} className="glass-card" style={{ padding: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 16, fontFamily: 'var(--font-orbitron)' }}>
                          {bus.plate}
                        </div>
                        <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700, marginTop: 4 }}>
                          {bus.model?.toUpperCase() || "—"} • CAPACITY: {bus.capacity || "—"}
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span style={{ 
                          fontSize: 9, 
                          fontWeight: 800, 
                          padding: '4px 10px', 
                          borderRadius: '20px', 
                          background: bus.status === "active" ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                          color: bus.status === "active" ? 'var(--primary)' : 'var(--text-muted)',
                          border: `1px solid ${bus.status === "active" ? 'rgba(16, 185, 129, 0.2)' : 'var(--border)'}`,
                        }}>
                          {bus.status.toUpperCase()}
                        </span>
                        <button
                          onClick={() => removeBus({ id: bus._id })}
                          style={{ background: 'rgba(239, 68, 68, 0.1)', border: "none", cursor: "pointer", color: "var(--danger)", padding: 8, borderRadius: '10px' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass-card" style={{ textAlign: 'center', padding: 40, border: '1px dashed var(--border)' }}>
                <Bus size={32} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: 12 }} />
                <p style={{ fontWeight: 800, fontSize: 12, color: 'var(--text-muted)' }}>INVENTORY EMPTY</p>
              </div>
            )}
          </>
        ))}

        {/* Drivers Tab */}
        {activeTab === "drivers" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '1px' }}>PERSONNEL ROSTER</h3>
              <button
                className="btn btn-primary"
                style={{ padding: "6px 14px", minHeight: "36px", fontSize: 11, borderRadius: '10px' }}
                onClick={() => setShowModal("driver")}
              >
                <Plus size={14} /> ADD PERSONNEL
              </button>
            </div>

            {users && users.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {users.map((u) => (
                  <div key={u.id} className="glass-card" style={{ padding: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontWeight: 800 }}>{u.name.toUpperCase()}</div>
                        <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 700, marginTop: 4 }}>
                          ID: {u.username.toUpperCase()}
                        </div>
                      </div>
                      <span style={{ 
                        fontSize: 9, 
                        fontWeight: 800, 
                        padding: '4px 10px', 
                        borderRadius: '20px', 
                        background: u.role === "admin" ? 'rgba(6, 182, 212, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                        color: u.role === "admin" ? 'var(--accent)' : 'var(--text)',
                        border: `1px solid ${u.role === "admin" ? 'rgba(6, 182, 212, 0.2)' : 'var(--border)'}`,
                      }}>
                        {u.role.toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass-card" style={{ textAlign: 'center', padding: 40, border: '1px dashed var(--border)' }}>
                <Users size={32} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: 12 }} />
                <p style={{ fontWeight: 800, fontSize: 12, color: 'var(--text-muted)' }}>ROSTER VACANT</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modals */}
      {showModal && (
        <div className="modal-overlay fade-in" onClick={() => setShowModal(null)} style={{ background: 'rgba(2, 6, 23, 0.8)', backdropFilter: 'blur(8px)' }}>
          <div className="glass-card modal" onClick={(e) => e.stopPropagation()} style={{ padding: 32, maxWidth: 500, border: '1px solid var(--border)' }}>
            {/* Route Modal */}
            {showModal === "route" && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                  <h3 style={{ fontFamily: 'var(--font-orbitron)', fontSize: 18, fontWeight: 800, margin: 0 }}>NEW CORRIDOR</h3>
                  <button onClick={() => setShowModal(null)} style={{ background: "none", border: "none", cursor: "pointer", color: 'var(--text-muted)' }}>
                    <X size={20} />
                  </button>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>ROUTE NAME</label>
                  <input
                    className="input"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '12px', padding: '12px' }}
                    placeholder="e.g., CBD - REMERA"
                    value={routeForm.name}
                    onChange={(e) => setRouteForm({ ...routeForm, name: e.target.value })}
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>DESCRIPTION</label>
                  <input
                    className="input"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '12px', padding: '12px' }}
                    placeholder="Optional details"
                    value={routeForm.description}
                    onChange={(e) => setRouteForm({ ...routeForm, description: e.target.value })}
                  />
                </div>

                <div style={{ marginBottom: 20 }}>
                  <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>THEME COLOR</label>
                  <input
                    type="color"
                    value={routeForm.color}
                    onChange={(e) => setRouteForm({ ...routeForm, color: e.target.value })}
                    style={{ width: '100%', height: 40, border: "none", cursor: "pointer", background: 'none' }}
                  />
                </div>

                <div style={{ marginBottom: 24 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                     <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)' }}>NODAL POINTS</label>
                     <button
                        onClick={addStopField}
                        style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}
                      >
                        + ADD NODE
                      </button>
                  </div>
                  <div style={{ maxHeight: '200px', overflowY: 'auto', paddingRight: 4 }}>
                    {routeForm.stops.map((stop, i) => (
                      <div key={i} style={{ display: "flex", gap: 8, marginBottom: 10, alignItems: "center" }}>
                        <input
                          className="input"
                          placeholder="Node name"
                          value={stop.name}
                          onChange={(e) => updateStop(i, "name", e.target.value)}
                          style={{ flex: 2, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '10px', fontSize: 13, padding: '10px' }}
                        />
                        <input
                          className="input"
                          placeholder="Lat"
                          value={stop.lat}
                          onChange={(e) => updateStop(i, "lat", e.target.value)}
                          style={{ flex: 1, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '10px', fontSize: 11, padding: '10px' }}
                        />
                        <input
                          className="input"
                          placeholder="Lng"
                          value={stop.lng}
                          onChange={(e) => updateStop(i, "lng", e.target.value)}
                          style={{ flex: 1, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '10px', fontSize: 11, padding: '10px' }}
                        />
                        <button
                          onClick={() => removeStop(i)}
                          style={{ background: "none", border: "none", cursor: "pointer", color: "var(--danger)" }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <button onClick={handleCreateRoute} className="btn btn-primary" style={{ width: '100%', borderRadius: '12px' }}>
                  INITIALIZE CORRIDOR
                </button>
              </>
            )}

            {/* Bus Modal */}
            {showModal === "bus" && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                  <h3 style={{ fontFamily: 'var(--font-orbitron)', fontSize: 18, fontWeight: 800, margin: 0 }}>HARDWARE REGISTRATION</h3>
                  <button onClick={() => setShowModal(null)} style={{ background: "none", border: "none", cursor: "pointer", color: 'var(--text-muted)' }}>
                    <X size={20} />
                  </button>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>PLATE ID</label>
                  <input
                    className="input"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '12px', padding: '12px' }}
                    placeholder="e.g., RAD 001A"
                    value={busForm.plate}
                    onChange={(e) => setBusForm({ ...busForm, plate: e.target.value })}
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>HARDWARE MODEL</label>
                  <input
                    className="input"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '12px', padding: '12px' }}
                    placeholder="e.g., TOYOTA COASTER"
                    value={busForm.model}
                    onChange={(e) => setBusForm({ ...busForm, model: e.target.value })}
                  />
                </div>

                <div style={{ marginBottom: 24 }}>
                  <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>UNIT CAPACITY</label>
                  <input
                    className="input"
                                        type="number"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '12px', padding: '12px' }}
                    placeholder="e.g., 30"
                    value={busForm.capacity}
                    onChange={(e) => setBusForm({ ...busForm, capacity: e.target.value })}
                  />
                </div>

                <button onClick={handleCreateBus} className="btn btn-primary" style={{ width: '100%', borderRadius: '12px' }}>
                  DEPLOY UNIT
                </button>
              </>
            )}

            {/* Driver Modal */}
            {showModal === "driver" && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                  <h3 style={{ fontFamily: 'var(--font-orbitron)', fontSize: 18, fontWeight: 800, margin: 0 }}>PERSONNEL ENROLLMENT</h3>
                  <button onClick={() => setShowModal(null)} style={{ background: "none", border: "none", cursor: "pointer", color: 'var(--text-muted)' }}>
                    <X size={20} />
                  </button>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>FULL NAME</label>
                  <input
                    className="input"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '12px', padding: '12px' }}
                    placeholder="ENTER NAME"
                    value={driverForm.name}
                    onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })}
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>ACCESS ID (USERNAME)</label>
                  <input
                    className="input"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '12px', padding: '12px' }}
                    placeholder="e.g., DRIVER_ ALPHA"
                    value={driverForm.username}
                    onChange={(e) => setDriverForm({ ...driverForm, username: e.target.value })}
                  />
                </div>

                <div style={{ marginBottom: 24 }}>
                  <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block' }}>ENCRYPTION KEY (PASSWORD)</label>
                  <input
                    className="input"
                    type="password"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: '12px', padding: '12px' }}
                    placeholder="********"
                    value={driverForm.password}
                    onChange={(e) => setDriverForm({ ...driverForm, password: e.target.value })}
                  />
                </div>

                <button onClick={handleCreateDriver} className="btn btn-primary" style={{ width: '100%', borderRadius: '12px' }}>
                  ENROLL PERSONNEL
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
