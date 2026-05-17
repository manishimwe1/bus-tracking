"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useAuth } from "../providers";
import { useRouter } from "next/navigation";
import { Bus, Lock, User, Eye, EyeOff, UserPlus, LogIn } from "lucide-react";

type Mode = "login" | "register";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"driver" | "admin">("driver");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const loginMutation = useMutation(api.auth.login);
  const createUserMutation = useMutation(api.auth.createUser);
  const { login } = useAuth();
  const router = useRouter();

  const resetForm = () => {
    setUsername("");
    setPassword("");
    setName("");
    setRole("driver");
    setError("");
    setSuccess("");
  };

  const switchMode = (newMode: Mode) => {
    resetForm();
    setMode(newMode);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please fill in all fields");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await loginMutation({ username, password });
      login({
        id: result.id,
        username: result.username,
        name: result.name,
        role: result.role,
      });

      if (result.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/driver");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password || !name) {
      setError("Please fill in all fields");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await createUserMutation({
        username,
        password,
        name,
        role,
      });
      setSuccess("Account created! You can now sign in.");
      setTimeout(() => {
        switchMode("login");
        setUsername(username);
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fade-in"
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 20,
            background: "var(--primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
            boxShadow: '0 0 25px var(--primary-glow)',
            position: 'relative'
          }}
        >
           <div className="pulse-dot" style={{ position: 'absolute', width: '100%', height: '100%', borderRadius: 'inherit', background: 'var(--primary)', opacity: 0.2 }} />
          <Bus size={36} color="#020617" />
        </div>
        <h1 style={{ fontFamily: 'var(--font-orbitron)', fontSize: 28, fontWeight: 800, letterSpacing: '1px' }}>
          SAFARI<span className="text-primary">BUS</span>
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 4, fontWeight: 700, letterSpacing: '0.5px' }}>
          {mode === "login" ? "IDENTITY VERIFICATION REQUIRED" : "CREATE NEW NEURAL LINK"}
        </p>
      </div>

      <div className="glass-card" style={{ width: "100%", maxWidth: 400, padding: 32, border: '1px solid var(--border)' }}>
        {/* Tab toggle */}
        <div style={{ display: "flex", gap: 8, marginBottom: 32, background: 'rgba(255,255,255,0.03)', padding: 4, borderRadius: '12px' }}>
          <button
            onClick={() => switchMode("login")}
            style={{
              flex: 1,
              padding: '10px',
              borderRadius: '10px',
              background: mode === "login" ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
              color: mode === "login" ? 'var(--primary)' : 'var(--text-muted)',
              border: 'none',
              fontWeight: 700,
              fontSize: 12,
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            SIGN IN
          </button>
          <button
            onClick={() => switchMode("register")}
            style={{
              flex: 1,
              padding: '10px',
              borderRadius: '10px',
              background: mode === "register" ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
              color: mode === "register" ? 'var(--primary)' : 'var(--text-muted)',
              border: 'none',
              fontWeight: 700,
              fontSize: 12,
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            REGISTER
          </button>
        </div>

        <form onSubmit={mode === "login" ? handleLogin : handleRegister}>
          {error && (
            <div
              style={{
                padding: "12px 16px",
                borderRadius: "12px",
                background: "rgba(239, 68, 68, 0.1)",
                color: "var(--danger)",
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 20,
                border: '1px solid rgba(239, 68, 68, 0.2)'
              }}
            >
              {error.toUpperCase()}
            </div>
          )}

          {success && (
            <div
              style={{
                padding: "12px 16px",
                borderRadius: "12px",
                background: "rgba(16, 185, 129, 0.1)",
                color: "var(--primary)",
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 20,
                border: '1px solid rgba(16, 185, 129, 0.2)'
              }}
            >
              {success.toUpperCase()}
            </div>
          )}

          {/* Registration fields */}
          {mode === "register" && (
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block', letterSpacing: '1px' }}>
                FULL NAME
              </label>
              <div style={{ position: "relative" }}>
                <User size={16} style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <input
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border)',
                    borderRadius: '12px',
                    padding: '12px 16px 12px 44px',
                    color: 'var(--text)',
                    fontSize: 14,
                    outline: 'none'
                  }}
                />
              </div>
            </div>
          )}

          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block', letterSpacing: '1px' }}>
              ACCESS KEY (USERNAME)
            </label>
            <div style={{ position: "relative" }}>
              <User size={16} style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                placeholder="commander_7"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                style={{
                  width: '100%',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border)',
                  borderRadius: '12px',
                  padding: '12px 16px 12px 44px',
                  color: 'var(--text)',
                  fontSize: 14,
                  outline: 'none'
                }}
              />
            </div>
          </div>

          <div style={{ marginBottom: mode === "register" ? 20 : 32 }}>
            <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block', letterSpacing: '1px' }}>
              ENCRYPTION PASSWORD
            </label>
            <div style={{ position: "relative" }}>
              <Lock size={16} style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="********"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border)',
                  borderRadius: '12px',
                  padding: '12px 44px',
                  color: 'var(--text)',
                  fontSize: 14,
                  outline: 'none'
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {mode === "register" && (
            <div style={{ marginBottom: 32 }}>
              <label style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, display: 'block', letterSpacing: '1px' }}>
                NETWORK ROLE
              </label>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setRole("driver")}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '12px',
                    background: role === "driver" ? 'var(--primary)' : 'rgba(255,255,255,0.03)',
                    color: role === "driver" ? '#020617' : 'var(--text)',
                    border: '1px solid var(--border)',
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: 'pointer'
                  }}
                >
                  DRIVER
                </button>
                <button
                  type="button"
                  onClick={() => setRole("admin")}
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: '12px',
                    background: role === "admin" ? 'var(--primary)' : 'rgba(255,255,255,0.03)',
                    color: role === "admin" ? '#020617' : 'var(--text)',
                    border: '1px solid var(--border)',
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: 'pointer'
                  }}
                >
                  ADMIN
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', height: 48, borderRadius: '12px', letterSpacing: '1px' }}
            disabled={loading}
          >
            {loading ? "PROCESSING..." : mode === "login" ? "INITIALIZE SESSION" : "REGISTER NODE"}
          </button>
        </form>
      </div>
      
      <p style={{ marginTop: 32, fontSize: 10, color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '2px' }}>
        &copy; 2026 SAFARIBUS NEURAL NETWORK
      </p>
    </div>
  );
}
