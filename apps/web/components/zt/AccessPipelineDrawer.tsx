"use client";

import { useState } from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { SlideOver } from "@/components/ui/SlideOver";
import { DataOriginBadge } from "@/components/ui/DataOriginBadge";
import {
  DecisionBadge,
  RequestStatusBadge,
  RiskLevelBadge,
} from "@/components/ui/StatusBadge";
import { DEMO_RESOURCES } from "@/lib/demo-data";
import { ApiError, ztaApi } from "@/lib/api";
import { useAuth } from "@/context/auth-context";
import type {
  AccessRequestRecord,
  PolicyDecisionRecord,
  RiskAssessmentRecord,
} from "@/types/zta";

export function AccessPipelineDrawer({
  open,
  onClose,
  knownResources,
  onCompleted,
}: {
  open: boolean;
  onClose: () => void;
  knownResources?: { id: string; name: string; slug: string }[];
  onCompleted?: () => void;
}) {
  const { token, isDemoMode, pushToast } = useAuth();

  const resourceChoices =
    knownResources && knownResources.length > 0 ? knownResources : DEMO_RESOURCES;

  const [resourceId, setResourceId] = useState(resourceChoices[0]?.id ?? "");
  const [requestedAction, setRequestedAction] = useState("READ");
  const [reason, setReason] = useState("Zero Trust verification check");

  const [activeRequest, setActiveRequest] = useState<AccessRequestRecord | null>(null);
  const [riskResult, setRiskResult] = useState<RiskAssessmentRecord | null>(null);
  const [policyResult, setPolicyResult] = useState<PolicyDecisionRecord | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [challengeNote, setChallengeNote] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [mfaVerified, setMfaVerified] = useState(false);

  const [busyStep, setBusyStep] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resetPipeline = () => {
    setActiveRequest(null);
    setRiskResult(null);
    setPolicyResult(null);
    setChallengeId(null);
    setChallengeNote(null);
    setOtp("");
    setMfaVerified(false);
    setErrorMsg(null);
  };

  const handleCreateRequest = async () => {
    setErrorMsg(null);
    setBusyStep("create");
    try {
      if (isDemoMode || !token) {
        const res = DEMO_RESOURCES.find((r) => r.id === resourceId) ?? DEMO_RESOURCES[0]!;
        const simulated: AccessRequestRecord = {
          id: `demo-req-${Date.now().toString(36)}`,
          userId: "demo-user",
          sessionId: "demo-session",
          resourceId: res.id,
          requestedAction,
          reason,
          status: "PENDING",
          requestedAt: new Date().toISOString(),
          resource: res,
          origin: "demo",
        };
        setActiveRequest(simulated);
        setRiskResult(null);
        setPolicyResult(null);
        setChallengeId(null);
        setMfaVerified(false);
        pushToast({
          title: "Simulated Access Request Created",
          description: `${requestedAction} on ${res.slug} (DEMO DATA)`,
          tone: "info",
        });
        return;
      }

      const res = await ztaApi.createAccessRequest(token, {
        resourceId: resourceId.trim(),
        requestedAction: requestedAction.trim().toUpperCase(),
        reason: reason.trim().length >= 5 ? reason.trim() : undefined,
      });
      setActiveRequest({ ...res.request, origin: "live" });
      setRiskResult(null);
      setPolicyResult(null);
      setChallengeId(null);
      setMfaVerified(false);
      pushToast({
        title: "Access Request Created",
        description: `Request ${res.request.id.slice(0, 8)} is pending risk evaluation.`,
        tone: "success",
      });
      onCompleted?.();
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Unable to create access request.";
      setErrorMsg(msg);
    } finally {
      setBusyStep(null);
    }
  };

  const handleAssessRisk = async () => {
    if (!activeRequest) return;
    setErrorMsg(null);
    setBusyStep("assess");
    try {
      if (isDemoMode || !token || activeRequest.origin === "demo") {
        const cls = activeRequest.resource?.classification ?? "INTERNAL";
        const resourceScore =
          cls === "RESTRICTED" ? 25 : cls === "CONFIDENTIAL" ? 15 : cls === "INTERNAL" ? 5 : 0;
        const score = Math.min(100, resourceScore + 15);
        const level =
          score >= 75 ? "CRITICAL" : score >= 50 ? "HIGH" : score >= 25 ? "MEDIUM" : "LOW";
        const simulated: RiskAssessmentRecord = {
          id: `demo-risk-${Date.now().toString(36)}`,
          accessRequestId: activeRequest.id,
          riskScore: score,
          riskLevel: level,
          signals: {
            device: "RECOGNIZED_DEVICE",
            ip: "NEW_IP",
            resourceClassification: cls,
            resourceRiskScore: resourceScore,
          },
          assessedAt: new Date().toISOString(),
        };
        setRiskResult(simulated);
        return;
      }

      const res = await ztaApi.assessRisk(token, activeRequest.id);
      setRiskResult(res.assessment);
      onCompleted?.();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Risk assessment failed.");
    } finally {
      setBusyStep(null);
    }
  };

  const handleEvaluatePolicy = async () => {
    if (!activeRequest || !riskResult) return;
    setErrorMsg(null);
    setBusyStep("evaluate");
    try {
      if (isDemoMode || !token || activeRequest.origin === "demo") {
        const decision =
          riskResult.riskLevel === "CRITICAL"
            ? "DENY"
            : riskResult.riskLevel === "HIGH" || riskResult.riskLevel === "MEDIUM"
              ? "REQUIRE_MFA"
              : "ALLOW";
        const simulated: PolicyDecisionRecord = {
          id: `demo-dec-${Date.now().toString(36)}`,
          accessRequestId: activeRequest.id,
          policyId: "demo-policy",
          riskAssessmentId: riskResult.id,
          decision,
          reason:
            decision === "DENY"
              ? 'Matched policy "Critical Risk Policy" and rule "Deny Critical Risk"'
              : decision === "REQUIRE_MFA"
                ? 'Matched policy "Standard Risk Policy" and rule "Require MFA for Medium Risk"'
                : 'Matched policy "Standard Risk Policy" and rule "Allow Low Risk"',
          decidedAt: new Date().toISOString(),
        };
        setPolicyResult(simulated);
        setActiveRequest((prev) => (prev ? { ...prev, status: "EVALUATED" } : prev));
        return;
      }

      const res = await ztaApi.evaluatePolicy(token, activeRequest.id);
      setPolicyResult(res.decision);
      setActiveRequest((prev) => (prev ? { ...prev, status: "EVALUATED" } : prev));
      onCompleted?.();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Policy evaluation failed.");
    } finally {
      setBusyStep(null);
    }
  };

  const handleCreateMfa = async () => {
    if (!activeRequest) return;
    setErrorMsg(null);
    setBusyStep("mfa-create");
    try {
      if (isDemoMode || !token || activeRequest.origin === "demo") {
        setChallengeId(`demo-ch-${Date.now().toString(36)}`);
        setChallengeNote("Demo OTP code: enter any 6 digits (e.g. 482910) to simulate verification.");
        return;
      }

      const res = await ztaApi.createMfaChallenge(token, activeRequest.id);
      setChallengeId(res.challenge.challengeId);
      setChallengeNote(res.challenge.message);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError ? err.message : "Failed to create MFA challenge."
      );
    } finally {
      setBusyStep(null);
    }
  };

  const handleVerifyMfa = async () => {
    if (!challengeId) return;
    setErrorMsg(null);
    setBusyStep("mfa-verify");
    try {
      if (isDemoMode || !token || activeRequest?.origin === "demo") {
        if (!/^\d{6}$/.test(otp)) {
          setErrorMsg("OTP must contain exactly 6 digits.");
          return;
        }
        setMfaVerified(true);
        setActiveRequest((prev) => (prev ? { ...prev, status: "COMPLETED" } : prev));
        pushToast({
          title: "MFA Challenge Verified (DEMO DATA)",
          description: "Simulated access request marked COMPLETED.",
          tone: "success",
        });
        return;
      }

      await ztaApi.verifyMfaChallenge(token, { challengeId, otp });
      setMfaVerified(true);
      setActiveRequest((prev) => (prev ? { ...prev, status: "COMPLETED" } : prev));
      pushToast({
        title: "MFA Verified",
        description: "Access request status updated to COMPLETED.",
        tone: "success",
      });
      onCompleted?.();
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "OTP verification failed.");
    } finally {
      setBusyStep(null);
    }
  };

  return (
    <SlideOver
      open={open}
      onClose={onClose}
      title="Zero Trust Access Pipeline"
      subtitle="Step-by-step Request → Risk Scoring → Policy Engine → Step-Up MFA"
      badge={<DataOriginBadge origin={isDemoMode || !token ? "demo" : "live"} />}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={resetPipeline}>
            Reset Flow
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      {errorMsg && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 8,
            background: "var(--status-deny-bg)",
            border: "1px solid var(--status-deny-border)",
            color: "#fda4af",
            fontSize: 12.5,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <ShieldAlert size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step 1: Create Access Request */}
      <div className="panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>1. Initiate Access Request</span>
          {activeRequest && <RequestStatusBadge status={activeRequest.status} />}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="zt-resource-select">
            Target Resource {token && !isDemoMode ? "(UUID from DB or select preset)" : ""}
          </label>
          <select
            id="zt-resource-select"
            className="select"
            value={resourceChoices.some((r) => r.id === resourceId) ? resourceId : "__custom__"}
            onChange={(e) => {
              if (e.target.value !== "__custom__") {
                setResourceId(e.target.value);
              }
            }}
          >
            {resourceChoices.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.slug})
              </option>
            ))}
            <option value="__custom__">Custom Resource UUID...</option>
          </select>
          {token && !isDemoMode && (
            <input
              className="input mono"
              style={{ fontSize: 12 }}
              value={resourceId}
              onChange={(e) => setResourceId(e.target.value)}
              placeholder="Paste live PostgreSQL Resource UUID"
              aria-label="Resource UUID"
            />
          )}
        </div>

        <div className="grid-2" style={{ gap: 10 }}>
          <div className="field">
            <label className="field-label" htmlFor="zt-action-select">
              Requested Action
            </label>
            <select
              id="zt-action-select"
              className="select"
              value={requestedAction}
              onChange={(e) => setRequestedAction(e.target.value)}
            >
              <option value="READ">READ</option>
              <option value="CREATE">CREATE</option>
              <option value="UPDATE">UPDATE</option>
              <option value="DELETE">DELETE</option>
              <option value="EXPORT">EXPORT</option>
              <option value="VERIFY_INTEGRITY">VERIFY_INTEGRITY</option>
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="zt-reason-input">
              Justification
            </label>
            <input
              id="zt-reason-input"
              className="input"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason (min 5 chars)"
            />
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleCreateRequest}
          disabled={busyStep === "create"}
        >
          {busyStep === "create" ? "Submitting..." : "Create Access Request"}
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Step 2: Risk Engine */}
      {activeRequest && (
        <div className="panel animate-in" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
              <Activity size={14} color="#22d3ee" /> 2. Contextual Risk Assessment
            </span>
            {riskResult && <RiskLevelBadge level={riskResult.riskLevel} />}
          </div>

          {!riskResult ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleAssessRisk}
              disabled={busyStep === "assess"}
            >
              {busyStep === "assess" ? "Evaluating Signals..." : "Run Risk Assessment"}
            </button>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                <span style={{ color: "var(--text-secondary)" }}>Computed Risk Score</span>
                <span className="mono tabular" style={{ fontWeight: 700, color: "#22d3ee" }}>
                  {riskResult.riskScore} / 100
                </span>
              </div>
              <pre className="code-block">{JSON.stringify(riskResult.signals, null, 2)}</pre>
            </div>
          )}
        </div>
      )}

      {/* Step 3: Policy Engine */}
      {riskResult && (
        <div className="panel animate-in" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
              <ShieldCheck size={14} color="#34d399" /> 3. Policy Engine Decision
            </span>
            {policyResult && <DecisionBadge decision={policyResult.decision} />}
          </div>

          {!policyResult ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleEvaluatePolicy}
              disabled={busyStep === "evaluate"}
            >
              {busyStep === "evaluate" ? "Evaluating Policies..." : "Evaluate Active Policies"}
            </button>
          ) : (
            <div style={{ fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.55 }}>
              {policyResult.reason}
            </div>
          )}
        </div>
      )}

      {/* Step 4: MFA Step-Up */}
      {policyResult?.decision === "REQUIRE_MFA" && (
        <div className="panel animate-in" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
              <Lock size={14} color="#fbbf24" /> 4. Step-Up MFA Verification
            </span>
            {mfaVerified && (
              <span className="badge badge-allow">
                <CheckCircle2 size={11} /> VERIFIED
              </span>
            )}
          </div>

          {!challengeId ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleCreateMfa}
              disabled={busyStep === "mfa-create"}
            >
              <KeyRound size={14} />
              {busyStep === "mfa-create" ? "Issuing Challenge..." : "Issue 6-Digit OTP Challenge"}
            </button>
          ) : !mfaVerified ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {challengeNote && (
                <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                  {challengeNote}
                </div>
              )}
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  className="input mono"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit OTP"
                  aria-label="6-digit OTP"
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleVerifyMfa}
                  disabled={busyStep === "mfa-verify" || otp.length !== 6}
                >
                  {busyStep === "mfa-verify" ? "Verifying..." : "Verify OTP"}
                </button>
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 12.5, color: "#34d399" }}>
              Challenge verified and access request transitioned to COMPLETED.
            </div>
          )}
        </div>
      )}
    </SlideOver>
  );
}
