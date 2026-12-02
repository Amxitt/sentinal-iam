"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  HardDrive,
  Laptop,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DataOriginBadge, DemoNoticeBanner } from "@/components/ui/DataOriginBadge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatCard } from "@/components/ui/StatCard";
import { SlideOver } from "@/components/ui/SlideOver";
import { TrustGauge } from "@/components/ui/Charts";
import { useAuth } from "@/context/auth-context";
import { DEMO_DEVICES } from "@/lib/demo-data";
import type { DeviceRecord } from "@/types/zta";

export default function DevicesPage() {
  const { pushToast } = useAuth();

  const [devices, setDevices] = useState<DeviceRecord[]>(DEMO_DEVICES);
  const [search, setSearch] = useState("");
  const [postureFilter, setPostureFilter] = useState<"ALL" | DeviceRecord["postureStatus"]>("ALL");
  const [selectedDevice, setSelectedDevice] = useState<DeviceRecord | null>(null);

  const filteredDevices = useMemo(() => {
    return devices.filter((d) => {
      const matchesPosture = postureFilter === "ALL" || d.postureStatus === postureFilter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        d.deviceFingerprint.toLowerCase().includes(q) ||
        d.platform.toLowerCase().includes(q) ||
        d.userDisplayName.toLowerCase().includes(q) ||
        d.userEmail.toLowerCase().includes(q);
      return matchesPosture && matchesSearch;
    });
  }, [devices, search, postureFilter]);

  const updatePosture = (
    deviceId: string,
    postureStatus: DeviceRecord["postureStatus"],
    trustScore: number
  ) => {
    setDevices((prev) =>
      prev.map((d) => (d.id === deviceId ? { ...d, postureStatus, trustScore } : d))
    );
    setSelectedDevice((prev) =>
      prev && prev.id === deviceId ? { ...prev, postureStatus, trustScore } : prev
    );
    pushToast({
      title: `Device Posture → ${postureStatus} (DEMO DATA)`,
      description: "Simulated device trust state updated locally.",
      tone: postureStatus === "QUARANTINED" ? "warning" : "success",
    });
  };

  const renderPostureBadge = (status: DeviceRecord["postureStatus"]) => {
    if (status === "TRUSTED") {
      return (
        <span className="badge badge-allow">
          <ShieldCheck size={11} /> TRUSTED
        </span>
      );
    }
    if (status === "NEEDS_REVIEW") {
      return (
        <span className="badge badge-warn">
          <AlertTriangle size={11} /> NEEDS REVIEW
        </span>
      );
    }
    return (
      <span className="badge badge-deny">
        <ShieldAlert size={11} /> QUARANTINED
      </span>
    );
  };

  const columns: Column<DeviceRecord>[] = [
    {
      key: "device",
      header: "Endpoint & Fingerprint",
      render: (d) => (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Laptop size={14} color="#22d3ee" />
            <span style={{ fontWeight: 600 }}>{d.platform}</span>
            <DataOriginBadge origin="demo" />
          </div>
          <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>
            {d.deviceFingerprint} · {d.osVersion}
          </div>
        </div>
      ),
    },
    {
      key: "owner",
      header: "Assigned Identity",
      render: (d) => (
        <div>
          <div style={{ fontWeight: 500 }}>{d.userDisplayName}</div>
          <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
            {d.userEmail}
          </div>
        </div>
      ),
    },
    {
      key: "signals",
      header: "Posture Signals",
      render: (d) => (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <span className={`badge ${d.diskEncrypted ? "badge-allow" : "badge-deny"}`} style={{ fontSize: 10 }}>
            <HardDrive size={10} /> {d.diskEncrypted ? "DISK ENC" : "UNENCRYPTED"}
          </span>
          <span className={`badge ${d.edrHealthy ? "badge-allow" : "badge-warn"}`} style={{ fontSize: 10 }}>
            {d.edrHealthy ? "EDR OK" : "EDR STALE"}
          </span>
        </div>
      ),
    },
    {
      key: "score",
      header: "Trust Score",
      render: (d) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 120 }}>
          <div
            style={{
              flex: 1,
              height: 6,
              borderRadius: 999,
              background: "rgba(148, 163, 184, 0.14)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${d.trustScore}%`,
                height: "100%",
                background:
                  d.trustScore >= 80
                    ? "#10b981"
                    : d.trustScore >= 50
                      ? "#f59e0b"
                      : "#f43f5e",
              }}
            />
          </div>
          <span className="mono tabular" style={{ fontSize: 12, fontWeight: 600 }}>
            {d.trustScore}
          </span>
        </div>
      ),
    },
    {
      key: "posture",
      header: "Posture",
      render: (d) => renderPostureBadge(d.postureStatus),
    },
    {
      key: "seen",
      header: "Last Seen",
      align: "right",
      render: (d) => (
        <span className="mono tabular" style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
          {new Date(d.lastSeenAt).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <AppShell
      title="Device Trust Monitoring"
      subtitle="Endpoint enrollment, hardware fingerprints & continuous posture telemetry"
    >
      <DemoNoticeBanner
        title="Simulated Endpoint Telemetry"
        description="The backend models Device in schema.prisma and checks session.deviceId in risk.service.ts, but does not yet expose GET /api/devices. All device records below are DEMO DATA."
      />

      <div className="kpi-grid">
        <StatCard
          title="Enrolled Devices"
          value={devices.length}
          subtitle="Registered device fingerprints"
          icon={<Cpu size={17} />}
          accent="cyan"
          origin="demo"
        />
        <StatCard
          title="Trusted Endpoints"
          value={devices.filter((d) => d.postureStatus === "TRUSTED").length}
          subtitle="0 device risk penalty in Risk Engine"
          icon={<CheckCircle2 size={17} />}
          accent="allow"
          origin="demo"
        />
        <StatCard
          title="Needs Review"
          value={devices.filter((d) => d.postureStatus === "NEEDS_REVIEW").length}
          subtitle="Stale EDR or OS patch lag"
          icon={<AlertTriangle size={17} />}
          accent="warn"
          origin="demo"
        />
        <StatCard
          title="Quarantined"
          value={devices.filter((d) => d.postureStatus === "QUARANTINED").length}
          subtitle="Triggers +25 UNKNOWN_DEVICE risk"
          icon={<ShieldAlert size={17} />}
          accent="deny"
          origin="demo"
        />
      </div>

      <div className="panel">
        <div className="panel-header" style={{ flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h2 style={{ fontSize: 15, fontWeight: 600 }}>Enrolled Endpoints</h2>
            <DataOriginBadge origin="demo" />
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <div style={{ position: "relative", width: 240 }}>
              <Search
                size={14}
                style={{
                  position: "absolute",
                  left: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--text-muted)",
                }}
              />
              <input
                className="input"
                style={{ paddingLeft: 32 }}
                placeholder="Search fingerprint, OS, owner..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search devices"
              />
            </div>

            <select
              className="select"
              style={{ width: 170 }}
              value={postureFilter}
              onChange={(e) =>
                setPostureFilter(e.target.value as "ALL" | DeviceRecord["postureStatus"])
              }
              aria-label="Filter by device posture"
            >
              <option value="ALL">All Postures</option>
              <option value="TRUSTED">TRUSTED</option>
              <option value="NEEDS_REVIEW">NEEDS_REVIEW</option>
              <option value="QUARANTINED">QUARANTINED</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredDevices}
          keyExtractor={(d) => d.id}
          onRowClick={(d) => setSelectedDevice(d)}
        />
      </div>

      <SlideOver
        open={Boolean(selectedDevice)}
        onClose={() => setSelectedDevice(null)}
        title={selectedDevice?.platform ?? ""}
        subtitle={selectedDevice?.deviceFingerprint ?? ""}
        badge={<DataOriginBadge origin="demo" />}
        footer={
          selectedDevice && (
            <>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => updatePosture(selectedDevice.id, "QUARANTINED", 24)}
              >
                Quarantine Device (Demo)
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => updatePosture(selectedDevice.id, "TRUSTED", 96)}
              >
                Mark Trusted (Demo)
              </button>
            </>
          )
        }
      >
        {selectedDevice && (
          <>
            <div className="panel" style={{ padding: 18 }}>
              <TrustGauge
                score={selectedDevice.trustScore}
                label={selectedDevice.postureStatus.replace("_", " ")}
                sublabel={`Owner: ${selectedDevice.userDisplayName} (${selectedDevice.userEmail})`}
                tone={
                  selectedDevice.trustScore >= 80
                    ? "allow"
                    : selectedDevice.trustScore >= 50
                      ? "warn"
                      : "deny"
                }
              />
            </div>

            <div className="panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 11 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                <span style={{ color: "var(--text-secondary)" }}>OS Build</span>
                <span className="mono">{selectedDevice.osVersion}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                <span style={{ color: "var(--text-secondary)" }}>Full-Disk Encryption</span>
                <span className="mono" style={{ color: selectedDevice.diskEncrypted ? "#34d399" : "#fb7185" }}>
                  {selectedDevice.diskEncrypted ? "VERIFIED" : "DISABLED"}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                <span style={{ color: "var(--text-secondary)" }}>EDR Telemetry Agent</span>
                <span className="mono" style={{ color: selectedDevice.edrHealthy ? "#34d399" : "#fbbf24" }}>
                  {selectedDevice.edrHealthy ? "HEALTHY" : "CHECK REQUIRED"}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                <span style={{ color: "var(--text-secondary)" }}>Enrolled At</span>
                <span className="mono">{new Date(selectedDevice.enrolledAt).toLocaleString()}</span>
              </div>
            </div>
          </>
        )}
      </SlideOver>
    </AppShell>
  );
}
