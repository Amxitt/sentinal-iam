"use client";

import type { ReactNode } from "react";
import type { DataOrigin } from "@/types/zta";
import { DataOriginBadge } from "./DataOriginBadge";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: ReactNode;
  accent?: "cyan" | "allow" | "warn" | "deny";
  origin: DataOrigin;
}

const accentColors = {
  cyan: {
    bg: "rgba(34, 211, 238, 0.1)",
    border: "rgba(34, 211, 238, 0.25)",
    color: "#22d3ee",
  },
  allow: {
    bg: "rgba(16, 185, 129, 0.1)",
    border: "rgba(16, 185, 129, 0.25)",
    color: "#34d399",
  },
  warn: {
    bg: "rgba(245, 158, 11, 0.1)",
    border: "rgba(245, 158, 11, 0.25)",
    color: "#fbbf24",
  },
  deny: {
    bg: "rgba(244, 63, 94, 0.1)",
    border: "rgba(244, 63, 94, 0.25)",
    color: "#fb7185",
  },
};

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  accent = "cyan",
  origin,
}: StatCardProps) {
  const palette = accentColors[accent];

  return (
    <div
      className="panel panel-interactive"
      style={{
        padding: "18px 20px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: palette.bg,
              border: `1px solid ${palette.border}`,
              color: palette.color,
            }}
          >
            {icon}
          </div>
          <span
            style={{
              fontSize: 12.5,
              fontWeight: 500,
              color: "var(--text-secondary)",
            }}
          >
            {title}
          </span>
        </div>
        <DataOriginBadge origin={origin} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div
          className="tabular"
          style={{
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: "-0.03em",
            lineHeight: 1.1,
            color: "var(--text-primary)",
          }}
        >
          {value}
        </div>
        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{subtitle}</div>
      </div>
    </div>
  );
}
