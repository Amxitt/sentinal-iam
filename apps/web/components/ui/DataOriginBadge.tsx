"use client";

import { Database, Sparkles } from "lucide-react";
import type { DataOrigin } from "@/types/zta";

export function DataOriginBadge({
  origin,
  label,
}: {
  origin: DataOrigin;
  label?: string;
}) {
  if (origin === "live") {
    return (
      <span
        className="badge badge-live"
        title="Backed by live Express + PostgreSQL API"
      >
        <Database size={10} />
        {label ?? "LIVE API"}
      </span>
    );
  }

  return (
    <span
      className="badge badge-demo"
      title="Simulated demonstration data (backend endpoint not yet exposed)"
    >
      <Sparkles size={10} />
      {label ?? "DEMO DATA"}
    </span>
  );
}

export function DemoNoticeBanner({
  title = "Simulated Telemetry Active",
  description,
}: {
  title?: string;
  description: string;
}) {
  return (
    <div className="demo-banner" role="note" aria-label="Demo Data Notice">
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span className="badge badge-demo">DEMO DATA</span>
        <div>
          <strong style={{ color: "#ede9fe", fontWeight: 600 }}>{title}:</strong>{" "}
          <span style={{ color: "#cbd5e1" }}>{description}</span>
        </div>
      </div>
    </div>
  );
}
