"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Fingerprint,
  Lock,
  Shield,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { ApiError } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const { user, isDemoMode, apiOnline, login, register, enterDemoMode } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user || isDemoMode) {
      router.replace("/");
    }
  }, [user, isDemoMode, router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register({
          displayName: displayName.trim(),
          username: username.trim(),
          email: email.trim(),
          password,
        });
      }
      router.push("/");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to reach authentication service. Verify Express server is running on port 3001, or use Demo Preview Mode.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
      }}
    >
      {/* Left Architecture Showcase */}
      <div
        style={{
          padding: "48px clamp(24px, 5vw, 64px)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          borderRight: "1px solid var(--border-subtle)",
          background:
            "radial-gradient(circle at 15% 20%, rgba(34,211,238,0.12), transparent 55%), linear-gradient(180deg, rgba(8,13,24,0.95), rgba(6,9,17,0.98))",
          gap: 36,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 11,
                background: "linear-gradient(135deg, rgba(34,211,238,0.24), rgba(16,185,129,0.2))",
                border: "1px solid rgba(34,211,238,0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#22d3ee",
              }}
            >
              <Shield size={21} />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-0.02em" }}>
                AegisZero
              </div>
              <div className="mono" style={{ fontSize: 10.5, color: "var(--text-muted)", letterSpacing: "0.08em" }}>
                ZERO TRUST IAM PLATFORM
              </div>
            </div>
          </div>

          <div className="badge badge-neutral">
            <span
              className="pulse-dot"
              style={{
                background:
                  apiOnline === true
                    ? "#10b981"
                    : apiOnline === false
                      ? "#f43f5e"
                      : "#f59e0b",
              }}
            />
            <span className="mono" style={{ fontSize: 10.5 }}>
              API {apiOnline === true ? "CONNECTED" : apiOnline === false ? "OFFLINE" : "PROBING"}
            </span>
          </div>
        </div>

        <div style={{ maxWidth: 500, display: "flex", flexDirection: "column", gap: 22 }}>
          <div className="badge badge-cyan" style={{ alignSelf: "flex-start" }}>
            <Fingerprint size={12} /> Continuous Identity & Risk Verification
          </div>

          <h1
            style={{
              fontSize: "clamp(28px, 3.4vw, 40px)",
              fontWeight: 700,
              letterSpacing: "-0.03em",
              lineHeight: 1.15,
            }}
          >
            Every request verified.
            <br />
            <span style={{ color: "#22d3ee" }}>Zero implicit trust.</span>
          </h1>

          <p style={{ fontSize: 14.5, color: "var(--text-secondary)", lineHeight: 1.65 }}>
            Centralized RBAC, contextual risk scoring across device &amp; IP telemetry,
            dynamic policy evaluation with step-up MFA, and Merkle-anchored audit trails.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 6 }}>
            {[
              "SHA-256 hashed bearer sessions with explicit revocation & expiry",
              "Real-time Risk Engine (Device, IP history & Resource classification)",
              "Priority-ordered Policy Engine (ALLOW / REQUIRE_MFA / DENY)",
              "Cryptographic Merkle batch anchoring via AuditAnchor.sol",
            ].map((item) => (
              <div
                key={item}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  fontSize: 13,
                  color: "#cbd5e1",
                }}
              >
                <CheckCircle2 size={16} color="#10b981" style={{ flexShrink: 0 }} />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mono" style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
          ZTA-IAM Control Plane · Express 5 + Next.js 16 + Prisma + PostgreSQL
        </div>
      </div>

      {/* Right Auth Card */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "40px 24px",
        }}
      >
        <div
          className="panel animate-in"
          style={{
            width: "min(440px, 100%)",
            padding: "28px 28px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Lock size={16} color="#22d3ee" />
              <h2 style={{ fontSize: 19, fontWeight: 650, letterSpacing: "-0.02em" }}>
                {mode === "login" ? "Operator Sign In" : "Provision Identity"}
              </h2>
            </div>
            <p style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
              {mode === "login"
                ? "Authenticate against /api/auth/login to receive a scoped session token."
                : "Register a new identity via /api/auth/register."}
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 6,
              padding: 4,
              borderRadius: 9,
              background: "var(--bg-input)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={mode === "login" ? "btn btn-secondary btn-sm" : "btn btn-ghost btn-sm"}
              style={{ width: "100%" }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={mode === "register" ? "btn btn-secondary btn-sm" : "btn btn-ghost btn-sm"}
              style={{ width: "100%" }}
            >
              Register
            </button>
          </div>

          {error && (
            <div
              role="alert"
              style={{
                padding: "10px 12px",
                borderRadius: 8,
                background: "var(--status-deny-bg)",
                border: "1px solid var(--status-deny-border)",
                color: "#fda4af",
                fontSize: 12.5,
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {mode === "register" && (
              <>
                <div className="field">
                  <label className="field-label" htmlFor="auth-display-name">
                    Display Name
                  </label>
                  <input
                    id="auth-display-name"
                    className="input"
                    required
                    minLength={2}
                    maxLength={100}
                    placeholder="Elena Vance"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="auth-username">
                    Username (alphanumeric &amp; underscore)
                  </label>
                  <input
                    id="auth-username"
                    className="input mono"
                    required
                    minLength={3}
                    maxLength={30}
                    pattern="^[a-zA-Z0-9_]+$"
                    placeholder="elena_vance"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="field">
              <label className="field-label" htmlFor="auth-email">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                className="input"
                required
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                className="input"
                required
                minLength={mode === "register" ? 8 : 1}
                maxLength={72}
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              style={{ width: "100%", padding: "10px 14px", marginTop: 4 }}
            >
              <ShieldCheck size={15} />
              <span>
                {submitting
                  ? mode === "login"
                    ? "Authenticating..."
                    : "Creating Identity..."
                  : mode === "login"
                    ? "Authenticate Session"
                    : "Create Account & Sign In"}
              </span>
              <ArrowRight size={14} />
            </button>
          </form>

          <div
            style={{
              borderTop: "1px solid var(--border-subtle)",
              paddingTop: 16,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: "100%" }}
              onClick={() => {
                enterDemoMode();
                router.push("/");
              }}
            >
              <Sparkles size={14} color="#c4b5fd" />
              <span>Launch Demo Workspace</span>
              <span className="badge badge-demo" style={{ marginLeft: "auto" }}>
                DEMO DATA
              </span>
            </button>
            <p style={{ fontSize: 11.5, color: "var(--text-muted)", textAlign: "center" }}>
              Demo mode previews all IAM, RBAC, Policy, Device, Session, and Audit
              workflows using clearly labelled simulated data.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
