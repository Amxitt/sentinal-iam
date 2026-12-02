"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Cpu,
  FileCheck2,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatCard } from "@/components/ui/StatCard";
import { DataOriginBadge, DemoNoticeBanner } from "@/components/ui/DataOriginBadge";
import {
  DecisionBadge,
  RequestStatusBadge,
  RiskLevelBadge,
} from "@/components/ui/StatusBadge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import {
  DecisionBreakdownChart,
  RiskTrendChart,
  TrustGauge,
} from "@/components/ui/Charts";
import { AccessPipelineDrawer } from "@/components/zt/AccessPipelineDrawer";
import { useAuth } from "@/context/auth-context";
import { ztaApi } from "@/lib/api";
import {
  DEMO_ACCESS_REQUESTS,
  DEMO_AUDIT_EVENTS,
  DEMO_DEVICES,
  DEMO_MERKLE_BATCHES,
  DEMO_ROLES,
  DEMO_TELEMETRY_SERIES,
  DEMO_USERS,
} from "@/lib/demo-data";
import type {
  AccessRequestRecord,
  AuditEventRecord,
  RoleRecord,
} from "@/types/zta";

export default function OverviewDashboardPage() {
  const { token, isDemoMode, sessionAuth } = useAuth();

  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [rolesOrigin, setRolesOrigin] = useState<"live" | "demo">("demo");

  const [accessRequests, setAccessRequests] = useState<AccessRequestRecord[]>([]);
  const [requestsOrigin, setRequestsOrigin] = useState<"live" | "demo">("demo");

  const [auditEvents, setAuditEvents] = useState<AuditEventRecord[]>([]);
  const [auditOrigin, setAuditOrigin] = useState<"live" | "demo">("demo");

  const [loading, setLoading] = useState(true);
  const [pipelineOpen, setPipelineOpen] = useState(false);

  const loadLiveData = useCallback(async () => {
    setLoading(true);
    if (!token || isDemoMode) {
      setRoles(DEMO_ROLES);
      setRolesOrigin("demo");
      setAccessRequests(DEMO_ACCESS_REQUESTS);
      setRequestsOrigin("demo");
      setAuditEvents(DEMO_AUDIT_EVENTS);
      setAuditOrigin("demo");
      setLoading(false);
      return;
    }

    const [rolesRes, reqRes, auditRes] = await Promise.allSettled([
      ztaApi.getRoles(token),
      ztaApi.getMyAccessRequests(token),
      ztaApi.getAuditLogs(token, 12),
    ]);

    if (rolesRes.status === "fulfilled") {
      setRoles(rolesRes.value.roles.map((r) => ({ ...r, origin: "live" })));
      setRolesOrigin("live");
    } else {
      setRoles(DEMO_ROLES);
      setRolesOrigin("demo");
    }

    if (reqRes.status === "fulfilled") {
      setAccessRequests(
        reqRes.value.requests.map((r) => ({ ...r, origin: "live" }))
      );
      setRequestsOrigin("live");
    } else {
      setAccessRequests(DEMO_ACCESS_REQUESTS);
      setRequestsOrigin("demo");
    }

    if (auditRes.status === "fulfilled") {
      setAuditEvents(
        auditRes.value.events.map((e) => ({ ...e, origin: "live" }))
      );
      setAuditOrigin("live");
    } else {
      setAuditEvents(DEMO_AUDIT_EVENTS);
      setAuditOrigin("demo");
    }

    setLoading(false);
  }, [token, isDemoMode]);

  useEffect(() => {
    void loadLiveData();
  }, [loadLiveData]);

  const trustedDevices = DEMO_DEVICES.filter(
    (d) => d.postureStatus === "TRUSTED"
  ).length;
  const activeUsers = DEMO_USERS.filter((u) => u.status === "ACTIVE").length;

  const requestColumns: Column<AccessRequestRecord>[] = [
    {
      key: "resource",
      header: "Target Resource",
      render: (r) => (
        <div>
          <div style={{ fontWeight: 600 }}>
            {r.resource?.name ?? r.resourceId.slice(0, 8)}
          </div>
          <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
            {r.resource?.slug ?? r.resourceId} · {r.requestedAction}
          </div>
        </div>
      ),
    },
    {
      key: "risk",
      header: "Risk Assessment",
      render: (r) => {
        const latest = r.riskAssessments?.[0];
        if (!latest) {
          return <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Pending</span>;
        }
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <RiskLevelBadge level={latest.riskLevel} />
            <span className="mono tabular" style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
              {latest.riskScore}
            </span>
          </div>
        );
      },
    },
    {
      key: "decision",
      header: "Policy Decision",
      render: (r) => {
        const dec = r.policyDecisions?.[0];
        if (!dec) {
          return <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Not evaluated</span>;
        }
        return <DecisionBadge decision={dec.decision} />;
      },
    },
    {
      key: "status",
      header: "State",
      render: (r) => <RequestStatusBadge status={r.status} />,
    },
    {
      key: "time",
      header: "Requested",
      align: "right",
      render: (r) => (
        <span className="mono tabular" style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
          {new Date(r.requestedAt).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <AppShell
      title="Security Command Center"
      subtitle={
        sessionAuth
          ? `Authenticated Session ${sessionAuth.sessionId.slice(0, 8)} · Continuous Zero Trust Posture`
          : "Zero Trust Posture & Identity Telemetry Overview"
      }
      actions={
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => void loadLiveData()}
          disabled={loading}
        >
          <RefreshCw size={13} />
          <span>Refresh</span>
        </button>
      }
    >
      {isDemoMode && (
        <DemoNoticeBanner
          title="Demo Workspace Mode"
          description="You are viewing simulated security telemetry. Sign in with a real account to query live PostgreSQL & Express APIs."
        />
      )}

      {/* Top KPI Cards */}
      <div className="kpi-grid">
        <StatCard
          title="My Access Requests"
          value={accessRequests.length}
          subtitle={
            requestsOrigin === "live"
              ? "From GET /api/access-requests/me"
              : "Simulated pipeline requests"
          }
          icon={<Activity size={17} />}
          accent="cyan"
          origin={requestsOrigin}
        />
        <StatCard
          title="RBAC Roles"
          value={roles.length}
          subtitle={
            rolesOrigin === "live"
              ? "From GET /api/roles"
              : "Seeded system & custom roles"
          }
          icon={<KeyRound size={17} />}
          accent="allow"
          origin={rolesOrigin}
        />
        <StatCard
          title="Audit Events"
          value={auditEvents.length}
          subtitle={
            auditOrigin === "live"
              ? "From GET /api/audit-logs"
              : "Recent simulated audit trail"
          }
          icon={<FileCheck2 size={17} />}
          accent="warn"
          origin={auditOrigin}
        />
        <StatCard
          title="Trusted Endpoints"
          value={`${trustedDevices} / ${DEMO_DEVICES.length}`}
          subtitle={`${activeUsers} active identities in demo directory`}
          icon={<Cpu size={17} />}
          accent="allow"
          origin="demo"
        />
      </div>

      {/* Telemetry Charts & Posture */}
      <div className="grid-main-aside">
        <div className="panel">
          <div className="panel-header">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h2 style={{ fontSize: 15, fontWeight: 600 }}>
                  24h Risk Score &amp; Evaluation Volume
                </h2>
                <DataOriginBadge origin="demo" />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                Simulated time-series telemetry (hourly aggregations require metrics endpoint)
              </p>
            </div>
            <Link href="/policies" className="btn btn-ghost btn-sm">
              Policies <ArrowUpRight size={13} />
            </Link>
          </div>
          <div className="panel-body">
            <RiskTrendChart data={DEMO_TELEMETRY_SERIES} />
          </div>
        </div>

        <div className="panel" style={{ display: "flex", flexDirection: "column" }}>
          <div className="panel-header">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h2 style={{ fontSize: 15, fontWeight: 600 }}>Zero Trust Posture</h2>
                <DataOriginBadge origin="demo" />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                Composite device, MFA &amp; policy enforcement index
              </p>
            </div>
          </div>
          <div
            className="panel-body"
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 20,
            }}
          >
            <TrustGauge
              score={86}
              label="Strong Enforcement"
              sublabel="3 active policies · 1 quarantined endpoint"
              tone="allow"
            />
            <DecisionBreakdownChart
              items={[
                { label: "Allowed (Low Risk)", count: 407, color: "#10b981" },
                { label: "Step-Up MFA Required", count: 134, color: "#f59e0b" },
                { label: "Denied (Critical / Default)", count: 29, color: "#f43f5e" },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Live Access Requests + Audit Feed */}
      <div className="grid-main-aside">
        <div className="panel">
          <div className="panel-header">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h2 style={{ fontSize: 15, fontWeight: 600 }}>
                  Recent Access Requests
                </h2>
                <DataOriginBadge origin={requestsOrigin} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                Zero Trust request evaluations, risk scores &amp; policy verdicts
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setPipelineOpen(true)}
            >
              <ShieldCheck size={13} />
              New Request
            </button>
          </div>
          <DataTable
            columns={requestColumns}
            data={accessRequests}
            keyExtractor={(r) => r.id}
            loading={loading}
            emptyTitle="No access requests yet"
            emptyDescription="Use the Access Simulator to submit an access request, score risk, and evaluate policy."
          />
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h2 style={{ fontSize: 15, fontWeight: 600 }}>
                  Security Event Stream
                </h2>
                <DataOriginBadge origin={auditOrigin} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                Latest IAM, Policy, Risk &amp; MFA audit records
              </p>
            </div>
            <Link href="/audit" className="btn btn-ghost btn-sm">
              Explorer <ArrowUpRight size={13} />
            </Link>
          </div>
          <div className="panel-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {auditEvents.slice(0, 5).map((ev) => {
              const isDeny = ev.action === "DENY" || ev.action === "VERIFICATION_FAILED";
              const isOk = ev.action === "ALLOW" || ev.action === "VERIFICATION_SUCCEEDED";
              return (
                <div
                  key={ev.id}
                  style={{
                    padding: "11px 13px",
                    borderRadius: 10,
                    background: "rgba(7, 11, 20, 0.7)",
                    border: "1px solid var(--border-subtle)",
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <div style={{ display: "flex", gap: 10, minWidth: 0 }}>
                    <div style={{ marginTop: 2 }}>
                      {isDeny ? (
                        <ShieldAlert size={15} color="#fb7185" />
                      ) : isOk ? (
                        <ShieldCheck size={15} color="#34d399" />
                      ) : (
                        <Activity size={15} color="#22d3ee" />
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                        {ev.eventType} · <span className="mono">{ev.action}</span>
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 2 }}>
                        {ev.user?.email ?? "system"}
                      </div>
                    </div>
                  </div>
                  <span className="mono tabular" style={{ fontSize: 10.5, color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                    {new Date(ev.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              );
            })}

            {/* Merkle Anchor Summary */}
            <div
              style={{
                marginTop: 4,
                padding: "12px 14px",
                borderRadius: 10,
                background: "rgba(16, 185, 129, 0.06)",
                border: "1px solid rgba(16, 185, 129, 0.22)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: "#a7f3d0" }}>
                    Merkle Batch Integrity
                  </span>
                  <DataOriginBadge origin="demo" />
                </div>
                <div className="mono" style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 3 }}>
                  Latest Root: {DEMO_MERKLE_BATCHES[0]?.merkleRoot.slice(0, 18)}...
                </div>
              </div>
              <Link href="/audit" className="btn btn-secondary btn-sm">
                Inspect
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Navigation Matrix */}
      <div className="grid-3">
        <Link href="/users" className="panel panel-interactive" style={{ padding: 18, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Users size={19} color="#22d3ee" />
            <div>
              <div style={{ fontWeight: 600 }}>Identity Directory</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Manage users &amp; assign RBAC roles</div>
            </div>
          </div>
          <ArrowUpRight size={16} color="#64748b" />
        </Link>
        <Link href="/rbac" className="panel panel-interactive" style={{ padding: 18, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <KeyRound size={19} color="#34d399" />
            <div>
              <div style={{ fontWeight: 600 }}>RBAC Permission Matrix</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Configure custom roles &amp; permissions</div>
            </div>
          </div>
          <ArrowUpRight size={16} color="#64748b" />
        </Link>
        <Link href="/sessions" className="panel panel-interactive" style={{ padding: 18, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <ShieldCheck size={19} color="#fbbf24" />
            <div>
              <div style={{ fontWeight: 600 }}>Active Session Monitor</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Inspect tokens, devices &amp; revocations</div>
            </div>
          </div>
          <ArrowUpRight size={16} color="#64748b" />
        </Link>
      </div>

      <AccessPipelineDrawer
        open={pipelineOpen}
        onClose={() => setPipelineOpen(false)}
        onCompleted={() => void loadLiveData()}
      />
    </AppShell>
  );
}
