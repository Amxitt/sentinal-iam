"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type {
  AccessDecision,
  AccessRequestStatus,
  AnchorStatus,
  ResourceClassification,
  RiskLevel,
  UserStatus,
} from "@/types/zta";

export function UserStatusBadge({ status }: { status: UserStatus }) {
  if (status === "ACTIVE") {
    return (
      <span className="badge badge-allow">
        <CheckCircle2 size={11} /> ACTIVE
      </span>
    );
  }
  if (status === "LOCKED") {
    return (
      <span className="badge badge-deny">
        <Lock size={11} /> LOCKED
      </span>
    );
  }
  return (
    <span className="badge badge-neutral">
      <XCircle size={11} /> DISABLED
    </span>
  );
}

export function RiskLevelBadge({ level }: { level: RiskLevel }) {
  switch (level) {
    case "LOW":
      return (
        <span className="badge badge-allow">
          <ShieldCheck size={11} /> LOW
        </span>
      );
    case "MEDIUM":
      return (
        <span className="badge badge-warn">
          <AlertTriangle size={11} /> MEDIUM
        </span>
      );
    case "HIGH":
      return (
        <span className="badge badge-deny">
          <ShieldAlert size={11} /> HIGH
        </span>
      );
    case "CRITICAL":
      return (
        <span className="badge badge-deny" style={{ fontWeight: 700 }}>
          <ShieldAlert size={11} /> CRITICAL
        </span>
      );
  }
}

export function DecisionBadge({ decision }: { decision: AccessDecision }) {
  switch (decision) {
    case "ALLOW":
      return (
        <span className="badge badge-allow">
          <CheckCircle2 size={11} /> ALLOW
        </span>
      );
    case "REQUIRE_MFA":
      return (
        <span className="badge badge-warn">
          <Lock size={11} /> REQUIRE MFA
        </span>
      );
    case "DENY":
      return (
        <span className="badge badge-deny">
          <XCircle size={11} /> DENY
        </span>
      );
  }
}

export function RequestStatusBadge({ status }: { status: AccessRequestStatus }) {
  switch (status) {
    case "COMPLETED":
      return <span className="badge badge-allow">COMPLETED</span>;
    case "EVALUATED":
      return <span className="badge badge-cyan">EVALUATED</span>;
    case "PENDING":
      return (
        <span className="badge badge-warn">
          <Clock size={11} /> PENDING
        </span>
      );
    case "EXPIRED":
      return <span className="badge badge-neutral">EXPIRED</span>;
  }
}

export function ClassificationBadge({
  classification,
}: {
  classification: ResourceClassification;
}) {
  switch (classification) {
    case "PUBLIC":
      return <span className="badge badge-neutral">PUBLIC</span>;
    case "INTERNAL":
      return <span className="badge badge-info">INTERNAL</span>;
    case "CONFIDENTIAL":
      return <span className="badge badge-warn">CONFIDENTIAL</span>;
    case "RESTRICTED":
      return <span className="badge badge-deny">RESTRICTED</span>;
  }
}

export function AnchorStatusBadge({ status }: { status: AnchorStatus }) {
  switch (status) {
    case "CONFIRMED":
      return (
        <span className="badge badge-allow">
          <CheckCircle2 size={11} /> CONFIRMED
        </span>
      );
    case "PENDING":
      return (
        <span className="badge badge-warn">
          <Clock size={11} /> PENDING
        </span>
      );
    case "FAILED":
      return (
        <span className="badge badge-deny">
          <XCircle size={11} /> FAILED
        </span>
      );
  }
}
