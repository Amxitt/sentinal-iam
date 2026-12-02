import type {
  AccessRequestRecord,
  AuditEventRecord,
  AuthUser,
  PolicyDecisionRecord,
  RiskAssessmentRecord,
  RoleRecord,
  SessionAuthInfo,
} from "@/types/zta";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? ""
).replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    const message =
      typeof data.message === "string"
        ? data.message
        : `Request failed with status ${res.status}`;
    throw new ApiError(message, res.status, data.errors ?? data);
  }

  return data as T;
}

export const ztaApi = {
  async getHealth(): Promise<{ status: string; service: string }> {
    return apiRequest("/health");
  },

  async register(input: {
    displayName: string;
    username: string;
    email: string;
    password: string;
  }): Promise<{ message: string; user: AuthUser }> {
    return apiRequest("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async login(input: {
    email: string;
    password: string;
  }): Promise<{ message: string; token: string; user: AuthUser }> {
    return apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async logout(token: string): Promise<{ message: string }> {
    return apiRequest("/api/auth/logout", { method: "POST" }, token);
  },

  async getSession(
    token: string
  ): Promise<{ message: string; auth: SessionAuthInfo }> {
    return apiRequest("/api/auth/session", { method: "GET" }, token);
  },

  async getRoles(token: string): Promise<{ roles: RoleRecord[] }> {
    return apiRequest("/api/roles", { method: "GET" }, token);
  },

  async createRole(
    token: string,
    input: { name: string; description?: string }
  ): Promise<{ message: string; role: RoleRecord }> {
    return apiRequest(
      "/api/roles",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
      token
    );
  },

  async updateRole(
    token: string,
    roleId: string,
    input: { name?: string; description?: string | null }
  ): Promise<{ message: string; role: RoleRecord }> {
    return apiRequest(
      `/api/roles/${roleId}`,
      {
        method: "PATCH",
        body: JSON.stringify(input),
      },
      token
    );
  },

  async deleteRole(
    token: string,
    roleId: string
  ): Promise<{ message: string }> {
    return apiRequest(`/api/roles/${roleId}`, { method: "DELETE" }, token);
  },

  async setRolePermissions(
    token: string,
    roleId: string,
    permissionIds: string[]
  ): Promise<{ message: string; role: RoleRecord }> {
    return apiRequest(
      `/api/roles/${roleId}/permissions`,
      {
        method: "PUT",
        body: JSON.stringify({ permissionIds }),
      },
      token
    );
  },

  async assignRole(
    token: string,
    input: { userId: string; roleId: string; expiresAt?: string }
  ): Promise<{ message: string }> {
    return apiRequest(
      "/api/roles/assign",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
      token
    );
  },

  async revokeRole(
    token: string,
    input: { userId: string; roleId: string }
  ): Promise<{ message: string }> {
    return apiRequest(
      "/api/roles/revoke",
      {
        method: "DELETE",
        body: JSON.stringify(input),
      },
      token
    );
  },

  async getMyAccessRequests(
    token: string
  ): Promise<{ requests: AccessRequestRecord[] }> {
    return apiRequest("/api/access-requests/me", { method: "GET" }, token);
  },

  async createAccessRequest(
    token: string,
    input: { resourceId: string; requestedAction: string; reason?: string }
  ): Promise<{ message: string; request: AccessRequestRecord }> {
    return apiRequest(
      "/api/access-requests",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
      token
    );
  },

  async assessRisk(
    token: string,
    requestId: string
  ): Promise<{ message: string; assessment: RiskAssessmentRecord }> {
    return apiRequest(
      `/api/access-requests/${requestId}/assess`,
      { method: "POST" },
      token
    );
  },

  async evaluatePolicy(
    token: string,
    requestId: string
  ): Promise<{ message: string; decision: PolicyDecisionRecord }> {
    return apiRequest(
      `/api/access-requests/${requestId}/evaluate`,
      { method: "POST" },
      token
    );
  },

  async createMfaChallenge(
    token: string,
    requestId: string
  ): Promise<{
    message: string;
    challenge: { challengeId: string; expiresAt: string; message: string };
  }> {
    return apiRequest(
      "/api/access-requests/mfa/challenge",
      {
        method: "POST",
        body: JSON.stringify({ requestId }),
      },
      token
    );
  },

  async verifyMfaChallenge(
    token: string,
    input: { challengeId: string; otp: string }
  ): Promise<{
    message: string;
    result: { verified: boolean; accessRequestId: string; message: string };
  }> {
    return apiRequest(
      "/api/access-requests/mfa/verify",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
      token
    );
  },

  async getAuditLogs(
    token: string,
    limit = 50
  ): Promise<{ count: number; events: AuditEventRecord[] }> {
    return apiRequest(`/api/audit-logs?limit=${limit}`, { method: "GET" }, token);
  },
};
