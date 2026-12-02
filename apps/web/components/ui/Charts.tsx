"use client";

import { useState } from "react";

export interface TelemetryPoint {
  label: string;
  allowed: number;
  mfa: number;
  denied: number;
  avgRisk: number;
}

export function RiskTrendChart({ data }: { data: TelemetryPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 640;
  const height = 220;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxVal = Math.max(
    100,
    ...data.map((d) => Math.max(d.allowed + d.mfa + d.denied, d.avgRisk))
  );

  const xFor = (i: number) =>
    padLeft + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);

  const yForRisk = (val: number) =>
    padTop + innerH - (Math.min(100, val) / 100) * innerH;

  const yForTotal = (val: number) =>
    padTop + innerH - (val / maxVal) * innerH;

  const riskPath = data
    .map((d, i) => `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yForRisk(d.avgRisk).toFixed(1)}`)
    .join(" ");

  const riskArea =
    data.length > 0
      ? `${riskPath} L ${xFor(data.length - 1).toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${xFor(0).toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : "";

  const volumePath = data
    .map(
      (d, i) =>
        `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yForTotal(d.allowed + d.mfa + d.denied).toFixed(1)}`
    )
    .join(" ");

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div style={{ position: "relative", width: "100%" }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}
        role="img"
        aria-label="Zero Trust Risk Score and Access Volume Trend"
      >
        <defs>
          <linearGradient id="riskFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((tick) => {
          const y = yForRisk(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="rgba(148, 163, 184, 0.1)"
                strokeDasharray="3 4"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="#64748b"
                fontSize="10"
                fontFamily="var(--font-geist-mono)"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {riskArea && <path d={riskArea} fill="url(#riskFill)" />}

        {volumePath && (
          <path
            d={volumePath}
            fill="none"
            stroke="#10b981"
            strokeWidth="2"
            strokeDasharray="4 4"
            opacity="0.75"
          />
        )}

        {riskPath && (
          <path
            d={riskPath}
            fill="none"
            stroke="#22d3ee"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {data.map((d, i) => {
          const x = xFor(i);
          const y = yForRisk(d.avgRisk);
          const isHovered = hoveredIdx === i;
          return (
            <g key={d.label}>
              {isHovered && (
                <line
                  x1={x}
                  x2={x}
                  y1={padTop}
                  y2={padTop + innerH}
                  stroke="rgba(34, 211, 238, 0.35)"
                  strokeWidth="1"
                />
              )}
              <circle
                cx={x}
                cy={y}
                r={isHovered ? 5.5 : 3.5}
                fill={isHovered ? "#22d3ee" : "#0b111e"}
                stroke="#22d3ee"
                strokeWidth="2"
              />
              <text
                x={x}
                y={height - 8}
                textAnchor="middle"
                fill={isHovered ? "#f1f5f9" : "#64748b"}
                fontSize="10.5"
                fontFamily="var(--font-geist-mono)"
              >
                {d.label}
              </text>
              <rect
                x={x - innerW / Math.max(data.length * 2, 2)}
                y={padTop}
                width={innerW / Math.max(data.length, 1)}
                height={innerH + 14}
                fill="transparent"
                style={{ cursor: "crosshair" }}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            </g>
          );
        })}
      </svg>

      {activePoint && hoveredIdx !== null && (
        <div
          style={{
            position: "absolute",
            top: 8,
            right: 12,
            background: "rgba(11, 17, 30, 0.96)",
            border: "1px solid var(--border-default)",
            borderRadius: 8,
            padding: "8px 12px",
            fontSize: 11.5,
            boxShadow: "var(--shadow-panel)",
            pointerEvents: "none",
            display: "flex",
            gap: 14,
          }}
        >
          <span className="mono" style={{ color: "var(--text-primary)", fontWeight: 600 }}>
            {activePoint.label}
          </span>
          <span style={{ color: "#22d3ee" }}>
            Risk: <strong className="tabular">{activePoint.avgRisk}</strong>
          </span>
          <span style={{ color: "#34d399" }}>
            Allow: <strong className="tabular">{activePoint.allowed}</strong>
          </span>
          <span style={{ color: "#fbbf24" }}>
            MFA: <strong className="tabular">{activePoint.mfa}</strong>
          </span>
          <span style={{ color: "#fb7185" }}>
            Deny: <strong className="tabular">{activePoint.denied}</strong>
          </span>
        </div>
      )}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          marginTop: 8,
          fontSize: 11.5,
          color: "var(--text-secondary)",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 12, height: 2.5, background: "#22d3ee", borderRadius: 2 }} />
          Mean Risk Score (0-100)
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span
            style={{
              width: 12,
              height: 0,
              borderTop: "2px dashed #10b981",
            }}
          />
          Total Evaluations
        </span>
      </div>
    </div>
  );
}

export function TrustGauge({
  score,
  label,
  sublabel,
  tone = "cyan",
}: {
  score: number;
  label: string;
  sublabel: string;
  tone?: "cyan" | "allow" | "warn" | "deny";
}) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const stroke =
    tone === "allow"
      ? "#10b981"
      : tone === "warn"
        ? "#f59e0b"
        : tone === "deny"
          ? "#f43f5e"
          : "#22d3ee";

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <div style={{ position: "relative", width: 108, height: 108, flexShrink: 0 }}>
        <svg viewBox="0 0 108 108" style={{ width: 108, height: 108, transform: "rotate(-90deg)" }}>
          <circle
            cx="54"
            cy="54"
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth="8"
          />
          <circle
            cx="54"
            cy="54"
            r={radius}
            fill="none"
            stroke={stroke}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 0.5s cubic-bezier(0.16, 1, 0.3, 1)" }}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span className="tabular" style={{ fontSize: 22, fontWeight: 700 }}>
            {clamped}
          </span>
          <span style={{ fontSize: 10, color: "var(--text-muted)" }}>/ 100</span>
        </div>
      </div>
      <div>
        <div style={{ fontSize: 14, fontWeight: 600 }}>{label}</div>
        <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 3 }}>
          {sublabel}
        </div>
      </div>
    </div>
  );
}

export function DecisionBreakdownChart({
  items,
}: {
  items: { label: string; count: number; color: string }[];
}) {
  const total = Math.max(
    1,
    items.reduce((acc, item) => acc + item.count, 0)
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div
        style={{
          height: 10,
          borderRadius: 999,
          overflow: "hidden",
          display: "flex",
          background: "rgba(148, 163, 184, 0.12)",
          gap: 2,
        }}
      >
        {items.map((item) => (
          <div
            key={item.label}
            style={{
              width: `${(item.count / total) * 100}%`,
              background: item.color,
              transition: "width 0.4s ease",
            }}
            title={`${item.label}: ${item.count}`}
          />
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        {items.map((item) => {
          const pct = Math.round((item.count / total) * 100);
          return (
            <div
              key={item.label}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: 12.5,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 2,
                    background: item.color,
                  }}
                />
                <span style={{ color: "var(--text-secondary)" }}>{item.label}</span>
              </div>
              <div className="tabular" style={{ display: "flex", gap: 10 }}>
                <span style={{ fontWeight: 600 }}>{item.count}</span>
                <span style={{ color: "var(--text-muted)", width: 34, textAlign: "right" }}>
                  {pct}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
