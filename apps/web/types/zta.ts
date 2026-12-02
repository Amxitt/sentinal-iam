export type UserStatus = "ACTIVE" | "DISABLED" | "LOCKED";
export type MFAType = "TOTP" | "EMAIL" | "SMS";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type AccessRequestStatus = "PENDING" | "EVALUATED" | "COMPLETED" | "EXPIRED";
export type AccessDecision = "ALLOW" | "DENY" | "REQUIRE_MFA";
export type ResourceClassification = "PUBLIC" | "INTERNAL" | "CONFIDENTIAL" | "RESTRICTED";
export type AnchorStatus = "PENDING" | "CONFIRMED" | "FAILED";
export type DataOrigin = "live" | "demo";

export interface AuthUser {
  id: string;
  displayName: string;
  username: string;
  email: string;
  status: UserStatus;
  createdAt?: string;
}

export interface SessionAuthInfo {
  userId: string;
  sessionId: string;
}

export interface RoleRecord {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  createdAt: string;
  _count?: {
    userRoles: number;
    rolePermissions: number;
  };
  permissionIds?: string[];
  origin?: DataOrigin;
}

export interface ResourceRecord {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  classification: ResourceClassification;
}

export interface PermissionRecord {
  id: string;
  resourceId: string;
  resourceSlug: string;
  resourceName: string;
  action: string;
  description?: string | null;
}

export interface UserDirectoryRecord {
  id: string;
  email: string;
  username: string;
  displayName: string;
  status: UserStatus;
  createdAt: string;
  roles: { roleId: string; roleName: string; expiresAt?: string | null }[];
  mfaFactors: MFAType[];
  deviceCount: number;
  lastActiveAt: string;
  riskTier: RiskLevel;
  origin: DataOrigin;
}

export interface PolicyCondition {
  riskLevel?: RiskLevel;
  resourceClassification?: ResourceClassification;
  requestedAction?: string;
}

export interface PolicyRuleRecord {
  id: string;
  policyId: string;
  name: string;
  condition: PolicyCondition;
  effect: AccessDecision;
  priority: number;
  isEnabled: boolean;
}

export interface PolicyRecord {
  id: string;
  name: string;
  description: string | null;
  version: number;
  priority: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  rules: PolicyRuleRecord[];
  origin: DataOrigin;
}

export interface RiskAssessmentRecord {
  id: string;
  accessRequestId: string;
  riskScore: number;
  riskLevel: RiskLevel;
  signals: Record<string, string | number>;
  assessedAt: string;
}

export interface PolicyDecisionRecord {
  id: string;
  accessRequestId: string;
  policyId: string;
  riskAssessmentId: string | null;
  decision: AccessDecision;
  reason: string;
  decidedAt: string;
}

export interface AccessRequestRecord {
  id: string;
  userId: string;
  sessionId: string;
  resourceId: string;
  requestedAction: string;
  reason?: string | null;
  status: AccessRequestStatus;
  requestedAt: string;
  resource?: ResourceRecord;
  riskAssessments?: RiskAssessmentRecord[];
  policyDecisions?: PolicyDecisionRecord[];
  origin?: DataOrigin;
}

export interface DeviceRecord {
  id: string;
  userId: string;
  userDisplayName: string;
  userEmail: string;
  deviceFingerprint: string;
  platform: string;
  osVersion: string;
  trustScore: number;
  postureStatus: "TRUSTED" | "NEEDS_REVIEW" | "QUARANTINED";
  diskEncrypted: boolean;
  edrHealthy: boolean;
  lastSeenAt: string;
  enrolledAt: string;
  origin: DataOrigin;
}

export interface ActiveSessionRecord {
  id: string;
  userId: string;
  userDisplayName: string;
  userEmail: string;
  deviceId: string | null;
  devicePlatform?: string;
  ipAddress: string | null;
  userAgent: string | null;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
  isCurrent?: boolean;
  origin: DataOrigin;
}

export interface AuditEventRecord {
  id: string;
  userId: string | null;
  sessionId: string | null;
  deviceId: string | null;
  accessRequestId: string | null;
  eventType: string;
  action: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  user?: {
    id: string;
    username: string;
    email: string;
  } | null;
  accessRequest?: {
    id: string;
    requestedAction: string;
    status: AccessRequestStatus;
  } | null;
  blockchainAnchor?: {
    id: string;
    contentHash: string;
    network: string;
    status: AnchorStatus;
    transactionHash: string | null;
    batchId: string | null;
    leafIndex: number | null;
  } | null;
  origin?: DataOrigin;
}

export interface MerkleBatchRecord {
  id: string;
  merkleRoot: string;
  network: string;
  status: AnchorStatus;
  transactionHash: string | null;
  blockNumber: string | null;
  eventCount: number;
  createdAt: string;
  anchoredAt: string | null;
  origin: DataOrigin;
}
