"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Blocks,
  CheckCircle2,
  FileCheck2,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DataOriginBadge, DemoNoticeBanner } from "@/components/ui/DataOriginBadge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { AnchorStatusBadge } from "@/components/ui/StatusBadge";
import { SlideOver } from "@/components/ui/SlideOver";
import { useAuth } from "@/context/auth-context";
import { ApiError, ztaApi } from "@/lib/api";
import { DEMO_AUDIT_EVENTS, DEMO_MERKLE_BATCHES } from "@/lib/demo-data";
import type { AuditEventRecord } from "@/types/zta";

export default function AuditPage() {
  const { token, isDemoMode, pushToast } = useAuth();

  const [events, setEvents] = useState<AuditEventRecord[]>(DEMO_AUDIT_EVENTS);
  const [origin, setOrigin] = useState<"live" | "demo">("demo");
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [eventTypeFilter, setEventTypeFilter] = useState("ALL");
  const [selectedEvent, setSelectedEvent] = useState<AuditEventRecord | null>(null);

  const loadAuditLogs = useCallback(async () => {
    setLoading(true);
    if (!token || isDemoMode) {
      setEvents(DEMO_AUDIT_EVENTS);
      setOrigin("demo");
      setLoading(false);
      return;
    }

    try {
      const res = await ztaApi.getAuditLogs(token, 100);
      setEvents(res.events.map((e) => ({ ...e, origin: "live" })));
      setOrigin("live");
    } catch (err) {
      setEvents(DEMO_AUDIT_EVENTS);
      setOrigin("demo");
      if (err instanceof ApiError && err.status === 403) {
        pushToast({
          title: "Audit Log Permission Required",
          description: "Your account lacks audit-logs:READ. Showing DEMO DATA.",
          tone: "warning",
        });
      }
    } finally {
      setLoading(false);
    }
  }, [token, isDemoMode, pushToast]);

  useEffect(() => {
    void loadAuditLogs();
  }, [loadAuditLogs]);

  const eventTypes = useMemo(() => {
    const types = new Set(events.map((e) => e.eventType));
    return ["ALL", ...Array.from(types)];
  }, [events]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const matchesType = eventTypeFilter === "ALL" || ev.eventType === eventTypeFilter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        ev.eventType.toLowerCase().includes(q) ||
        ev.action.toLowerCase().includes(q) ||
        (ev.user?.email.toLowerCase().includes(q) ?? false) ||
        JSON.stringify(ev.metadata ?? {}).toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [events, eventTypeFilter, search]);

  const columns: Column<AuditEventRecord>[] = [
    {
      key: "type",
      header: "Event & Action",
      render: (ev) => (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="badge badge-cyan mono" style={{ fontSize: 10.5 }}>
              {ev.eventType}
            </span>
            <span className="mono" style={{ fontWeight: 600, fontSize: 12.5 }}>
              {ev.action}
            </span>
          </div>
          <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 3 }}>
            {ev.id}
          </div>
        </div>
      ),
    },
    {
      key: "actor",
      header: "Actor",
      render: (ev) =>
        ev.user ? (
          <div>
            <div style={{ fontWeight: 500 }}>@{ev.user.username}</div>
            <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
              {ev.user.email}
            </div>
          </div>
        ) : (
          <span className="mono" style={{ fontSize: 12, color: "var(--text-muted)" }}>
            system
          </span>
        ),
    },
    {
      key: "request",
      header: "Access Request",
      render: (ev) =>
        ev.accessRequest ? (
          <span className="mono" style={{ fontSize: 11.5 }}>
            {ev.accessRequest.requestedAction} ({ev.accessRequest.status})
          </span>
        ) : (
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>—</span>
        ),
    },
    {
      key: "anchor",
      header: "Merkle Anchor",
      render: (ev) =>
        ev.blockchainAnchor ? (
          <AnchorStatusBadge status={ev.blockchainAnchor.status} />
        ) : (
          <span className="badge badge-neutral">UNBATCHED</span>
        ),
    },
    {
      key: "time",
      header: "Timestamp",
      align: "right",
      render: (ev) => (
        <span className="mono tabular" style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
          {new Date(ev.createdAt).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <AppShell
      title="Audit Logs & Integrity"
      subtitle="Tamper-evident security event ledger & Merkle root blockchain anchoring"
      actions={
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => void loadAuditLogs()}
          disabled={loading}
        >
          <RefreshCw size={13} />
          <span>Refresh</span>
        </button>
      }
    >
      {origin === "demo" && (
        <DemoNoticeBanner
          title="Simulated Audit Stream"
          description="Audit events are displaying DEMO DATA. Sign in with audit-logs:READ permission to stream live records from GET /api/audit-logs."
        />
      )}

      {/* Merkle Batch Integrity Overview */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Blocks size={17} color="#22d3ee" />
              <h2 style={{ fontSize: 15, fontWeight: 600 }}>
                Merkle Batch Anchors (AuditAnchor.sol)
              </h2>
              <DataOriginBadge origin="demo" />
            </div>
            <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
              Matches blockchain.service.ts &amp; merkle.service.ts keccak256 tree structure (anchoring HTTP routes not yet exposed)
            </p>
          </div>
        </div>

        <div className="panel-body">
          <div className="grid-2">
            {DEMO_MERKLE_BATCHES.map((batch) => (
              <div
                key={batch.id}
                style={{
                  padding: 15,
                  borderRadius: 10,
                  background: "var(--bg-input)",
                  border: "1px solid var(--border-subtle)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className="mono" style={{ fontSize: 12, fontWeight: 600 }}>
                      Batch {batch.id}
                    </span>
                    <span className="badge badge-neutral mono" style={{ fontSize: 10 }}>
                      {batch.network} · {batch.eventCount} events
                    </span>
                  </div>
                  <AnchorStatusBadge status={batch.status} />
                </div>

                <div className="mono" style={{ fontSize: 11.5, color: "#22d3ee", wordBreak: "break-all" }}>
                  Root: {batch.merkleRoot}
                </div>

                <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                  {batch.transactionHash
                    ? `Tx: ${batch.transactionHash.slice(0, 26)}... (Block #${batch.blockNumber})`
                    : "Pending on-chain submitRoot() confirmation"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Audit Event Table */}
      <div className="panel">
        <div className="panel-header" style={{ flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <FileCheck2 size={16} color="#34d399" />
            <h2 style={{ fontSize: 15, fontWeight: 600 }}>
              Security Audit Events ({filteredEvents.length})
            </h2>
            <DataOriginBadge origin={origin} />
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <div style={{ position: "relative", width: 250 }}>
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
                placeholder="Search actor, action, metadata..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search audit events"
              />
            </div>

            <select
              className="select"
              style={{ width: 185 }}
              value={eventTypeFilter}
              onChange={(e) => setEventTypeFilter(e.target.value)}
              aria-label="Filter by event type"
            >
              {eventTypes.map((type) => (
                <option key={type} value={type}>
                  {type === "ALL" ? "All Event Types" : type}
                </option>
              ))}
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredEvents}
          keyExtractor={(ev) => ev.id}
          loading={loading}
          onRowClick={(ev) => setSelectedEvent(ev)}
        />
      </div>

      {/* Event Detail Drawer */}
      <SlideOver
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent ? `${selectedEvent.eventType} · ${selectedEvent.action}` : ""}
        subtitle={selectedEvent ? new Date(selectedEvent.createdAt).toLocaleString() : ""}
        badge={<DataOriginBadge origin={selectedEvent?.origin ?? origin} />}
      >
        {selectedEvent && (
          <>
            <div className="panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                <span style={{ color: "var(--text-secondary)" }}>Event ID</span>
                <span className="mono" style={{ fontSize: 11 }}>{selectedEvent.id}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                <span style={{ color: "var(--text-secondary)" }}>Actor</span>
                <span className="mono">{selectedEvent.user?.email ?? "system"}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                <span style={{ color: "var(--text-secondary)" }}>Session ID</span>
                <span className="mono" style={{ fontSize: 11 }}>
                  {selectedEvent.sessionId ?? "—"}
                </span>
              </div>
            </div>

            <div className="panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>Event Metadata Payload</div>
              <pre className="code-block">
                {JSON.stringify(selectedEvent.metadata ?? {}, null, 2)}
              </pre>
            </div>

            {selectedEvent.blockchainAnchor ? (
              <div className="panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
                    <CheckCircle2 size={14} color="#10b981" /> Blockchain Anchor Proof
                  </span>
                  <AnchorStatusBadge status={selectedEvent.blockchainAnchor.status} />
                </div>
                <div className="mono" style={{ fontSize: 11, color: "var(--text-secondary)", wordBreak: "break-all" }}>
                  SHA-256 Content Hash: {selectedEvent.blockchainAnchor.contentHash}
                </div>
                {selectedEvent.blockchainAnchor.transactionHash && (
                  <div className="mono" style={{ fontSize: 11, color: "#22d3ee", wordBreak: "break-all" }}>
                    Tx Hash: {selectedEvent.blockchainAnchor.transactionHash}
                  </div>
                )}
              </div>
            ) : (
              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  background: "var(--status-warn-bg)",
                  border: "1px solid var(--status-warn-border)",
                  color: "#fde68a",
                  fontSize: 12.5,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <ShieldAlert size={15} />
                <span>This event is not yet batched into a Merkle root.</span>
              </div>
            )}
          </>
        )}
      </SlideOver>
    </AppShell>
  );
}
