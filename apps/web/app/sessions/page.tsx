"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  Globe,
  LogOut,
  Radio,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DataOriginBadge, DemoNoticeBanner } from "@/components/ui/DataOriginBadge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatCard } from "@/components/ui/StatCard";
import { useAuth } from "@/context/auth-context";
import { DEMO_SESSIONS } from "@/lib/demo-data";
import type { ActiveSessionRecord } from "@/types/zta";

export default function SessionsPage() {
  const router = useRouter();
  const { token, isDemoMode, user, sessionAuth, logout, pushToast } = useAuth();

  const [demoSessions, setDemoSessions] = useState<ActiveSessionRecord[]>(DEMO_SESSIONS);
  const [filter, setFilter] = useState<"ALL" | "ACTIVE" | "REVOKED">("ALL");

  const filteredDemoSessions = useMemo(() => {
    return demoSessions.filter((s) => {
      if (filter === "ACTIVE") return !s.revokedAt;
      if (filter === "REVOKED") return Boolean(s.revokedAt);
      return true;
    });
  }, [demoSessions, filter]);

  const handleRevokeDemoSession = (sessionId: string) => {
    setDemoSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId ? { ...s, revokedAt: new Date().toISOString() } : s
      )
    );
    pushToast({
      title: "Session Revoked (DEMO DATA)",
      description: `Simulated session ${sessionId.slice(0, 8)} marked revokedAt.`,
      tone: "warning",
    });
  };

  const columns: Column<ActiveSessionRecord>[] = [
    {
      key: "identity",
      header: "Identity",
      render: (s) => (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontWeight: 600 }}>{s.userDisplayName}</span>
            <DataOriginBadge origin="demo" />
          </div>
          <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
            {s.userEmail}
          </div>
        </div>
      ),
    },
    {
      key: "network",
      header: "IP & Agent",
      render: (s) => (
        <div>
          <div className="mono" style={{ fontSize: 12 }}>
            {s.ipAddress ?? "Unknown IP"}
          </div>
          <div
            style={{
              fontSize: 11,
              color: "var(--text-muted)",
              maxWidth: 260,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {s.userAgent ?? "—"}
          </div>
        </div>
      ),
    },
    {
      key: "device",
      header: "Device Binding",
      render: (s) =>
        s.deviceId ? (
          <span className="badge badge-allow">{s.devicePlatform ?? "Recognized"}</span>
        ) : (
          <span className="badge badge-warn">Unrecognized Device</span>
        ),
    },
    {
      key: "state",
      header: "State",
      render: (s) =>
        s.revokedAt ? (
          <span className="badge badge-deny">
            <XCircle size={11} /> REVOKED
          </span>
        ) : (
          <span className="badge badge-allow">
            <Radio size={11} /> ACTIVE
          </span>
        ),
    },
    {
      key: "expires",
      header: "Expires",
      render: (s) => (
        <span className="mono tabular" style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
          {new Date(s.expiresAt).toLocaleString()}
        </span>
      ),
    },
    {
      key: "action",
      header: "Action",
      align: "right",
      render: (s) =>
        !s.revokedAt ? (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => handleRevokeDemoSession(s.id)}
          >
            Revoke
          </button>
        ) : (
          <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
            Terminated
          </span>
        ),
    },
  ];

  return (
    <AppShell
      title="Active Sessions"
      subtitle="Bearer session inspection, device binding & token revocation"
    >
      {/* Live Current Session Panel */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <ShieldCheck size={17} color="#10b981" />
              <h2 style={{ fontSize: 15, fontWeight: 600 }}>Current Operator Session</h2>
              <DataOriginBadge origin={token && !isDemoMode && sessionAuth ? "live" : "demo"} />
            </div>
            <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
              {token && !isDemoMode && sessionAuth
                ? "Verified directly via GET /api/auth/session"
                : "Running in Demo Preview Mode (no live Bearer session token)"}
            </p>
          </div>

          {token && !isDemoMode && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={async () => {
                await logout();
                router.push("/login");
              }}
            >
              <LogOut size={13} />
              <span>Revoke Current Session (/api/auth/logout)</span>
            </button>
          )}
        </div>

        <div className="panel-body">
          <div className="grid-3">
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                background: "var(--bg-input)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Operator Identity</div>
              <div style={{ fontWeight: 600, marginTop: 4 }}>{user?.displayName ?? "—"}</div>
              <div className="mono" style={{ fontSize: 11.5, color: "var(--text-secondary)", marginTop: 2 }}>
                {user?.email ?? "—"}
              </div>
            </div>
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                background: "var(--bg-input)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Session ID</div>
              <div className="mono" style={{ fontSize: 12.5, fontWeight: 600, marginTop: 4, color: "#22d3ee" }}>
                {sessionAuth?.sessionId ?? "demo-session-preview"}
              </div>
              <div style={{ fontSize: 11.5, color: "var(--text-secondary)", marginTop: 2 }}>
                SHA-256 hashed opaque bearer token (7d TTL)
              </div>
            </div>
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                background: "var(--bg-input)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>User ID</div>
              <div className="mono" style={{ fontSize: 12, marginTop: 4 }}>
                {sessionAuth?.userId ?? user?.id ?? "—"}
              </div>
            </div>
          </div>
        </div>
      </div>

      <DemoNoticeBanner
        title="Simulated Organization Session Table"
        description="Your own active session above is verified live via GET /api/auth/session, while organization-wide session listing below uses DEMO DATA (backend global session listing endpoint not yet exposed)."
      />

      <div className="kpi-grid">
        <StatCard
          title="Simulated Sessions"
          value={demoSessions.length}
          subtitle="Organization-wide session inventory"
          icon={<Globe size={17} />}
          accent="cyan"
          origin="demo"
        />
        <StatCard
          title="Active Tokens"
          value={demoSessions.filter((s) => !s.revokedAt).length}
          subtitle="Non-revoked active sessions"
          icon={<Radio size={17} />}
          accent="allow"
          origin="demo"
        />
        <StatCard
          title="Revoked Tokens"
          value={demoSessions.filter((s) => Boolean(s.revokedAt)).length}
          subtitle="Explicitly terminated sessions"
          icon={<XCircle size={17} />}
          accent="deny"
          origin="demo"
        />
        <StatCard
          title="Session TTL Policy"
          value="7 Days"
          subtitle="Enforced in auth.service.ts"
          icon={<Clock size={17} />}
          accent="warn"
          origin="live"
        />
      </div>

      <div className="panel">
        <div className="panel-header" style={{ alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h2 style={{ fontSize: 15, fontWeight: 600 }}>Session Inventory</h2>
            <DataOriginBadge origin="demo" />
          </div>

          <select
            className="select"
            style={{ width: 160 }}
            value={filter}
            onChange={(e) => setFilter(e.target.value as "ALL" | "ACTIVE" | "REVOKED")}
            aria-label="Filter sessions"
          >
            <option value="ALL">All Sessions</option>
            <option value="ACTIVE">Active Only</option>
            <option value="REVOKED">Revoked Only</option>
          </select>
        </div>

        <DataTable
          columns={columns}
          data={filteredDemoSessions}
          keyExtractor={(s) => s.id}
        />
      </div>
    </AppShell>
  );
}
