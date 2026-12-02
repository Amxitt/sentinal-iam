"use client";

import { useMemo, useState } from "react";
import {
  Play,
  Plus,
  ShieldCheck,
  Sliders,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DataOriginBadge, DemoNoticeBanner } from "@/components/ui/DataOriginBadge";
import { DecisionBadge, RiskLevelBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/SlideOver";
import { useAuth } from "@/context/auth-context";
import { DEMO_POLICIES } from "@/lib/demo-data";
import type {
  AccessDecision,
  PolicyRecord,
  ResourceClassification,
  RiskLevel,
} from "@/types/zta";

export default function PoliciesPage() {
  const { pushToast } = useAuth();

  const [policies, setPolicies] = useState<PolicyRecord[]>(DEMO_POLICIES);

  // Interactive Dry-Run Simulator (mirrors policy.service.ts exact matching logic)
  const [simRisk, setSimRisk] = useState<RiskLevel>("MEDIUM");
  const [simClass, setSimClass] = useState<ResourceClassification>("RESTRICTED");
  const [simAction, setSimAction] = useState("READ");

  // Create Policy Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newPolicyName, setNewPolicyName] = useState("");
  const [newPolicyDesc, setNewPolicyDesc] = useState("");
  const [newRuleName, setNewRuleName] = useState("");
  const [newRuleRisk, setNewRuleRisk] = useState<RiskLevel | "">("HIGH");
  const [newRuleClass, setNewRuleClass] = useState<ResourceClassification | "">("");
  const [newRuleEffect, setNewRuleEffect] = useState<AccessDecision>("REQUIRE_MFA");

  const simulationResult = useMemo(() => {
    const activePolicies = [...policies]
      .filter((p) => p.isActive)
      .sort((a, b) => a.priority - b.priority);

    for (const policy of activePolicies) {
      const enabledRules = [...policy.rules]
        .filter((r) => r.isEnabled)
        .sort((a, b) => a.priority - b.priority);

      for (const rule of enabledRules) {
        const cond = rule.condition;
        const matches =
          (!cond.riskLevel || cond.riskLevel === simRisk) &&
          (!cond.resourceClassification || cond.resourceClassification === simClass) &&
          (!cond.requestedAction || cond.requestedAction === simAction);

        if (matches) {
          return {
            decision: rule.effect,
            policyName: policy.name,
            ruleName: rule.name,
            reason: `Matched policy "${policy.name}" and rule "${rule.name}"`,
          };
        }
      }
    }

    return {
      decision: "DENY" as AccessDecision,
      policyName: null,
      ruleName: null,
      reason: "No policy rule matched. Access denied by default.",
    };
  }, [policies, simRisk, simClass, simAction]);

  const togglePolicyActive = (policyId: string) => {
    setPolicies((prev) =>
      prev.map((p) => (p.id === policyId ? { ...p, isActive: !p.isActive } : p))
    );
    pushToast({
      title: "Policy State Toggled (DEMO DATA)",
      description: "Dry-run simulator updated immediately.",
      tone: "info",
    });
  };

  const toggleRuleEnabled = (policyId: string, ruleId: string) => {
    setPolicies((prev) =>
      prev.map((p) =>
        p.id === policyId
          ? {
              ...p,
              rules: p.rules.map((r) =>
                r.id === ruleId ? { ...r, isEnabled: !r.isEnabled } : r
              ),
            }
          : p
      )
    );
  };

  const handleCreatePolicy = () => {
    if (!newPolicyName.trim() || !newRuleName.trim()) return;
    const id = `demo-pol-${Date.now().toString(36)}`;
    const newPolicy: PolicyRecord = {
      id,
      name: newPolicyName.trim(),
      description: newPolicyDesc.trim() || null,
      version: 1,
      priority: policies.length + 1,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      origin: "demo",
      rules: [
        {
          id: `demo-rule-${Date.now().toString(36)}`,
          policyId: id,
          name: newRuleName.trim(),
          condition: {
            ...(newRuleRisk ? { riskLevel: newRuleRisk } : {}),
            ...(newRuleClass ? { resourceClassification: newRuleClass } : {}),
          },
          effect: newRuleEffect,
          priority: 1,
          isEnabled: true,
        },
      ],
    };
    setPolicies((prev) => [...prev, newPolicy]);
    setCreateOpen(false);
    setNewPolicyName("");
    setNewPolicyDesc("");
    setNewRuleName("");
    pushToast({
      title: "Policy Created (DEMO DATA)",
      description: `Added "${newPolicy.name}" to simulated policy engine.`,
      tone: "info",
    });
  };

  return (
    <AppShell
      title="Zero Trust Access Policies"
      subtitle="Priority-ordered policy evaluation rules & real-time dry-run simulator"
      actions={
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setCreateOpen(true)}
        >
          <Plus size={14} />
          <span>New Policy</span>
        </button>
      }
    >
      <DemoNoticeBanner
        title="Simulated Policy Catalog"
        description="These policies reflect the seeded definitions in packages/Prisma/seed.ts. Policy management CRUD routes are not yet exposed on apps/server, so edits here update the local DEMO DATA simulator only."
      />

      <div className="grid-main-aside">
        {/* Policies List */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {policies
            .slice()
            .sort((a, b) => a.priority - b.priority)
            .map((policy) => (
              <div key={policy.id} className="panel">
                <div className="panel-header">
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <span className="badge badge-neutral mono">P{policy.priority}</span>
                      <h2 style={{ fontSize: 15, fontWeight: 600 }}>{policy.name}</h2>
                      <span className="badge badge-cyan mono">v{policy.version}</span>
                      <DataOriginBadge origin="demo" />
                    </div>
                    {policy.description && (
                      <p style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 4 }}>
                        {policy.description}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => togglePolicyActive(policy.id)}
                    aria-label={`Toggle ${policy.name}`}
                  >
                    {policy.isActive ? (
                      <>
                        <ToggleRight size={20} color="#10b981" />
                        <span style={{ color: "#34d399" }}>Active</span>
                      </>
                    ) : (
                      <>
                        <ToggleLeft size={20} color="#64748b" />
                        <span style={{ color: "var(--text-muted)" }}>Inactive</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="panel-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {policy.rules
                    .slice()
                    .sort((a, b) => a.priority - b.priority)
                    .map((rule) => (
                      <div
                        key={rule.id}
                        style={{
                          padding: "12px 14px",
                          borderRadius: 10,
                          background: "var(--bg-input)",
                          border: "1px solid var(--border-subtle)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: 12,
                          opacity: policy.isActive && rule.isEnabled ? 1 : 0.52,
                        }}
                      >
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                              #{rule.priority}
                            </span>
                            <span style={{ fontWeight: 600, fontSize: 13 }}>{rule.name}</span>
                          </div>
                          <div className="mono" style={{ fontSize: 11.5, color: "#cbd5e1" }}>
                            condition: {JSON.stringify(rule.condition)}
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <DecisionBadge decision={rule.effect} />
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => toggleRuleEnabled(policy.id, rule.id)}
                          >
                            {rule.isEnabled ? "Disable" : "Enable"}
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ))}
        </div>

        {/* Dry-Run Policy Simulator */}
        <div className="panel" style={{ alignSelf: "start", position: "sticky", top: 88 }}>
          <div className="panel-header">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Sliders size={16} color="#22d3ee" />
                <h2 style={{ fontSize: 15, fontWeight: 600 }}>Policy Dry-Run Engine</h2>
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                Mirrors evaluateAccessRequest() rule matching in policy.service.ts
              </p>
            </div>
            <DataOriginBadge origin="demo" />
          </div>

          <div className="panel-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="field">
              <label className="field-label" htmlFor="sim-risk">
                Assessed Risk Level
              </label>
              <select
                id="sim-risk"
                className="select"
                value={simRisk}
                onChange={(e) => setSimRisk(e.target.value as RiskLevel)}
              >
                <option value="LOW">LOW (0–24)</option>
                <option value="MEDIUM">MEDIUM (25–49)</option>
                <option value="HIGH">HIGH (50–74)</option>
                <option value="CRITICAL">CRITICAL (75–100)</option>
              </select>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="sim-class">
                Resource Classification
              </label>
              <select
                id="sim-class"
                className="select"
                value={simClass}
                onChange={(e) => setSimClass(e.target.value as ResourceClassification)}
              >
                <option value="PUBLIC">PUBLIC</option>
                <option value="INTERNAL">INTERNAL</option>
                <option value="CONFIDENTIAL">CONFIDENTIAL</option>
                <option value="RESTRICTED">RESTRICTED</option>
              </select>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="sim-action">
                Requested Action
              </label>
              <select
                id="sim-action"
                className="select"
                value={simAction}
                onChange={(e) => setSimAction(e.target.value)}
              >
                <option value="READ">READ</option>
                <option value="CREATE">CREATE</option>
                <option value="UPDATE">UPDATE</option>
                <option value="DELETE">DELETE</option>
                <option value="EXPORT">EXPORT</option>
              </select>
            </div>

            <div
              style={{
                padding: 16,
                borderRadius: 10,
                background: "var(--bg-input)",
                border: "1px solid var(--border-default)",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: 12, color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: 6 }}>
                  <Play size={13} color="#22d3ee" /> Simulated Verdict
                </span>
                <DecisionBadge decision={simulationResult.decision} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Input Risk:</span>
                <RiskLevelBadge level={simRisk} />
              </div>
              <p style={{ fontSize: 12.5, color: "#cbd5e1", lineHeight: 1.5 }}>
                {simulationResult.reason}
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, color: "var(--text-muted)" }}>
              <ShieldCheck size={14} color="#10b981" />
              <span>Fail-closed default: unmatched requests return DENY.</span>
            </div>
          </div>
        </div>
      </div>

      {/* New Policy Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Zero Trust Policy (DEMO DATA)"
        subtitle="Creates a simulated policy and rule in the local evaluation engine"
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleCreatePolicy}>
              Add Policy
            </button>
          </>
        }
      >
        <div className="field">
          <label className="field-label" htmlFor="pol-name">Policy Name</label>
          <input
            id="pol-name"
            className="input"
            placeholder="Restricted Export Guard"
            value={newPolicyName}
            onChange={(e) => setNewPolicyName(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="pol-desc">Description</label>
          <input
            id="pol-desc"
            className="input"
            placeholder="Requires MFA for restricted resource access"
            value={newPolicyDesc}
            onChange={(e) => setNewPolicyDesc(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="rule-name">Primary Rule Name</label>
          <input
            id="rule-name"
            className="input"
            placeholder="Enforce MFA on High Risk"
            value={newRuleName}
            onChange={(e) => setNewRuleName(e.target.value)}
          />
        </div>
        <div className="grid-3" style={{ gap: 10 }}>
          <div className="field">
            <label className="field-label" htmlFor="rule-risk">Risk Level</label>
            <select
              id="rule-risk"
              className="select"
              value={newRuleRisk}
              onChange={(e) => setNewRuleRisk(e.target.value as RiskLevel | "")}
            >
              <option value="">Any</option>
              <option value="LOW">LOW</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="HIGH">HIGH</option>
              <option value="CRITICAL">CRITICAL</option>
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="rule-class">Classification</label>
            <select
              id="rule-class"
              className="select"
              value={newRuleClass}
              onChange={(e) => setNewRuleClass(e.target.value as ResourceClassification | "")}
            >
              <option value="">Any</option>
              <option value="PUBLIC">PUBLIC</option>
              <option value="INTERNAL">INTERNAL</option>
              <option value="CONFIDENTIAL">CONFIDENTIAL</option>
              <option value="RESTRICTED">RESTRICTED</option>
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="rule-effect">Effect</label>
            <select
              id="rule-effect"
              className="select"
              value={newRuleEffect}
              onChange={(e) => setNewRuleEffect(e.target.value as AccessDecision)}
            >
              <option value="ALLOW">ALLOW</option>
              <option value="REQUIRE_MFA">REQUIRE_MFA</option>
              <option value="DENY">DENY</option>
            </select>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
