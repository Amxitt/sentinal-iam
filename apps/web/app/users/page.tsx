"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  KeyRound,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
  Users as UsersIcon,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DataOriginBadge, DemoNoticeBanner } from "@/components/ui/DataOriginBadge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { RiskLevelBadge, UserStatusBadge } from "@/components/ui/StatusBadge";
import { Modal, SlideOver } from "@/components/ui/SlideOver";
import { StatCard } from "@/components/ui/StatCard";
import { useAuth } from "@/context/auth-context";
import { ApiError, ztaApi } from "@/lib/api";
import { DEMO_ROLES, DEMO_USERS } from "@/lib/demo-data";
import type { RoleRecord, UserDirectoryRecord, UserStatus } from "@/types/zta";

export default function UsersPage() {
  const { token, isDemoMode, user: currentUser, pushToast } = useAuth();

  const [users, setUsers] = useState<UserDirectoryRecord[]>(DEMO_USERS);
  const [roles, setRoles] = useState<RoleRecord[]>(DEMO_ROLES);
  const [rolesOrigin, setRolesOrigin] = useState<"live" | "demo">("demo");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<UserStatus | "ALL">("ALL");
  const [selectedUser, setSelectedUser] = useState<UserDirectoryRecord | null>(null);

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [targetUserId, setTargetUserId] = useState("");
  const [targetRoleId, setTargetRoleId] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [assignBusy, setAssignBusy] = useState(false);

  const loadRoles = useCallback(async () => {
    if (!token || isDemoMode) {
      setRoles(DEMO_ROLES);
      setRolesOrigin("demo");
      return;
    }
    try {
      const res = await ztaApi.getRoles(token);
      setRoles(res.roles.map((r) => ({ ...r, origin: "live" })));
      setRolesOrigin("live");
      if (res.roles[0]) {
        setTargetRoleId(res.roles[0].id);
      }
    } catch {
      setRoles(DEMO_ROLES);
      setRolesOrigin("demo");
    }
  }, [token, isDemoMode]);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesStatus = statusFilter === "ALL" || u.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [users, search, statusFilter]);

  const handleAssignRole = async () => {
    if (!targetUserId.trim() || !targetRoleId.trim()) return;
    setAssignBusy(true);
    try {
      const selectedRole = roles.find((r) => r.id === targetRoleId);
      if (token && !isDemoMode) {
        await ztaApi.assignRole(token, {
          userId: targetUserId.trim(),
          roleId: targetRoleId.trim(),
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined,
        });
        pushToast({
          title: "Role Assigned (Live API)",
          description: `Assigned ${selectedRole?.name ?? targetRoleId} via POST /api/roles/assign`,
          tone: "success",
        });
      }

      // Sync visible directory entry if matching
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== targetUserId.trim()) return u;
          const exists = u.roles.some((r) => r.roleId === targetRoleId);
          const nextRoles = exists
            ? u.roles
            : [
                ...u.roles,
                {
                  roleId: targetRoleId,
                  roleName: selectedRole?.name ?? "ASSIGNED_ROLE",
                  expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
                },
              ];
          return { ...u, roles: nextRoles };
        })
      );
      if (selectedUser && selectedUser.id === targetUserId.trim()) {
        setSelectedUser((prev) =>
          prev
            ? {
                ...prev,
                roles: prev.roles.some((r) => r.roleId === targetRoleId)
                  ? prev.roles
                  : [
                      ...prev.roles,
                      {
                        roleId: targetRoleId,
                        roleName: selectedRole?.name ?? "ASSIGNED_ROLE",
                        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
                      },
                    ],
              }
            : null
        );
      }

      if (isDemoMode || !token) {
        pushToast({
          title: "Role Assigned (DEMO DATA)",
          description: `Simulated assignment for ${selectedRole?.name ?? "role"}`,
          tone: "info",
        });
      }
      setAssignModalOpen(false);
    } catch (err) {
      pushToast({
        title: "Role Assignment Failed",
        description: err instanceof ApiError ? err.message : "Could not assign role",
        tone: "error",
      });
    } finally {
      setAssignBusy(false);
    }
  };

  const handleRevokeRole = async (userId: string, roleId: string, roleName: string) => {
    try {
      if (token && !isDemoMode && rolesOrigin === "live") {
        await ztaApi.revokeRole(token, { userId, roleId });
        pushToast({
          title: "Role Revoked (Live API)",
          description: `Removed ${roleName} via DELETE /api/roles/revoke`,
          tone: "success",
        });
      } else {
        pushToast({
          title: "Role Revoked (DEMO DATA)",
          description: `Removed ${roleName} from simulated directory user`,
          tone: "info",
        });
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? { ...u, roles: u.roles.filter((r) => r.roleId !== roleId) }
            : u
        )
      );
      setSelectedUser((prev) =>
        prev && prev.id === userId
          ? { ...prev, roles: prev.roles.filter((r) => r.roleId !== roleId) }
          : prev
      );
    } catch (err) {
      pushToast({
        title: "Revocation Failed",
        description: err instanceof ApiError ? err.message : "Could not revoke role",
        tone: "error",
      });
    }
  };

  const toggleDemoStatus = (userId: string, nextStatus: UserStatus) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u))
    );
    setSelectedUser((prev) =>
      prev && prev.id === userId ? { ...prev, status: nextStatus } : prev
    );
    pushToast({
      title: `Status Updated to ${nextStatus} (DEMO DATA)`,
      description: "Simulated identity state updated locally.",
      tone: "info",
    });
  };

  const columns: Column<UserDirectoryRecord>[] = [
    {
      key: "identity",
      header: "Identity",
      render: (u) => (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontWeight: 600 }}>{u.displayName}</span>
            <DataOriginBadge origin={u.origin} />
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 2 }}>
            @{u.username} · {u.email}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Account Status",
      render: (u) => <UserStatusBadge status={u.status} />,
    },
    {
      key: "roles",
      header: "Assigned Roles",
      render: (u) => (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {u.roles.length === 0 ? (
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>No roles</span>
          ) : (
            u.roles.map((r) => (
              <span key={r.roleId} className="badge badge-cyan mono" style={{ fontSize: 10.5 }}>
                {r.roleName}
              </span>
            ))
          )}
        </div>
      ),
    },
    {
      key: "mfa",
      header: "MFA Factors",
      render: (u) =>
        u.mfaFactors.length > 0 ? (
          <div style={{ display: "flex", gap: 5 }}>
            {u.mfaFactors.map((m) => (
              <span key={m} className="badge badge-neutral mono" style={{ fontSize: 10 }}>
                {m}
              </span>
            ))}
          </div>
        ) : (
          <span className="badge badge-warn">UNENROLLED</span>
        ),
    },
    {
      key: "risk",
      header: "Risk Tier",
      render: (u) => <RiskLevelBadge level={u.riskTier} />,
    },
    {
      key: "lastSeen",
      header: "Last Active",
      align: "right",
      render: (u) => (
        <span className="mono tabular" style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
          {new Date(u.lastActiveAt).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <AppShell
      title="Users & Identities"
      subtitle="Identity lifecycle, MFA enrollment posture & RBAC role bindings"
      actions={
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setTargetUserId(currentUser?.id ?? users[0]?.id ?? "");
            setTargetRoleId(roles[0]?.id ?? "");
            setAssignModalOpen(true);
          }}
        >
          <Plus size={14} />
          <span>Assign Role</span>
        </button>
      }
    >
      <DemoNoticeBanner
        title="Simulated Identity Directory"
        description="The backend does not yet expose GET /api/users, so the directory table below displays DEMO DATA. Role assignments/revocations execute against live /api/roles/assign and /api/roles/revoke when signed in."
      />

      <div className="kpi-grid">
        <StatCard
          title="Directory Identities"
          value={users.length}
          subtitle="Simulated enterprise user directory"
          icon={<UsersIcon size={17} />}
          accent="cyan"
          origin="demo"
        />
        <StatCard
          title="Active Accounts"
          value={users.filter((u) => u.status === "ACTIVE").length}
          subtitle="Permitted to establish sessions"
          icon={<UserCheck size={17} />}
          accent="allow"
          origin="demo"
        />
        <StatCard
          title="Locked / Disabled"
          value={users.filter((u) => u.status !== "ACTIVE").length}
          subtitle="Blocked by authentication middleware"
          icon={<Lock size={17} />}
          accent="deny"
          origin="demo"
        />
        <StatCard
          title="Available Roles"
          value={roles.length}
          subtitle={rolesOrigin === "live" ? "Loaded from GET /api/roles" : "Seeded RBAC role definitions"}
          icon={<KeyRound size={17} />}
          accent="warn"
          origin={rolesOrigin}
        />
      </div>

      {/* Directory Table */}
      <div className="panel">
        <div
          className="panel-header"
          style={{ flexWrap: "wrap", alignItems: "center" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h2 style={{ fontSize: 15, fontWeight: 600 }}>Identity Directory</h2>
            <DataOriginBadge origin="demo" />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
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
                placeholder="Search name, email, username..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search identities"
              />
            </div>

            <select
              className="select"
              style={{ width: 150 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as UserStatus | "ALL")}
              aria-label="Filter by user status"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="LOCKED">LOCKED</option>
              <option value="DISABLED">DISABLED</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={filteredUsers}
          keyExtractor={(u) => u.id}
          onRowClick={(u) => setSelectedUser(u)}
        />
      </div>

      {/* Identity Detail Drawer */}
      <SlideOver
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.displayName ?? ""}
        subtitle={selectedUser ? `@${selectedUser.username} · ${selectedUser.email}` : ""}
        badge={<DataOriginBadge origin="demo" />}
        footer={
          selectedUser && (
            <>
              {selectedUser.status !== "LOCKED" ? (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => toggleDemoStatus(selectedUser.id, "LOCKED")}
                >
                  <Lock size={13} /> Lock Account (Demo)
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => toggleDemoStatus(selectedUser.id, "ACTIVE")}
                >
                  <UserCheck size={13} /> Unlock Account (Demo)
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setTargetUserId(selectedUser.id);
                  setAssignModalOpen(true);
                }}
              >
                <Plus size={13} /> Assign Role
              </button>
            </>
          )
        }
      >
        {selectedUser && (
          <>
            <div className="panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>Account Status</span>
                <UserStatusBadge status={selectedUser.status} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>Risk Tier</span>
                <RiskLevelBadge level={selectedUser.riskTier} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>Enrolled Devices</span>
                <span className="mono tabular">{selectedUser.deviceCount}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>Identity UUID</span>
                <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                  {selectedUser.id}
                </span>
              </div>
            </div>

            <div className="panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>Assigned RBAC Roles</div>
              {selectedUser.roles.length === 0 ? (
                <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                  No active role assignments.
                </div>
              ) : (
                selectedUser.roles.map((r) => (
                  <div
                    key={r.roleId}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 12px",
                      borderRadius: 8,
                      background: "var(--bg-input)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div>
                      <div className="mono" style={{ fontSize: 12.5, fontWeight: 600, color: "#22d3ee" }}>
                        {r.roleName}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>
                        {r.expiresAt
                          ? `Expires ${new Date(r.expiresAt).toLocaleDateString()}`
                          : "Permanent assignment"}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => void handleRevokeRole(selectedUser.id, r.roleId, r.roleName)}
                      aria-label={`Revoke ${r.roleName}`}
                    >
                      <Trash2 size={14} color="#fb7185" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>MFA Factors</div>
              {selectedUser.mfaFactors.length > 0 ? (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {selectedUser.mfaFactors.map((factor) => (
                    <span key={factor} className="badge badge-allow mono">
                      {factor} VERIFIED
                    </span>
                  ))}
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: "#fbbf24" }}>
                  <ShieldAlert size={15} /> No MFA factors enrolled
                </div>
              )}
            </div>
          </>
        )}
      </SlideOver>

      {/* Assign Role Modal */}
      <Modal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Assign RBAC Role"
        subtitle={
          token && !isDemoMode
            ? "Executes POST /api/roles/assign using live UUIDs"
            : "Simulated role assignment (DEMO DATA)"
        }
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setAssignModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={assignBusy || !targetUserId || !targetRoleId}
              onClick={() => void handleAssignRole()}
            >
              {assignBusy ? "Assigning..." : "Confirm Assignment"}
            </button>
          </>
        }
      >
        <div className="field">
          <label className="field-label" htmlFor="assign-user-id">
            Target User UUID
          </label>
          <input
            id="assign-user-id"
            className="input mono"
            value={targetUserId}
            onChange={(e) => setTargetUserId(e.target.value)}
            placeholder="PostgreSQL User UUID"
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="assign-role-id">
            Role ({rolesOrigin === "live" ? "Live API" : "Demo"})
          </label>
          <select
            id="assign-role-id"
            className="select"
            value={targetRoleId}
            onChange={(e) => setTargetRoleId(e.target.value)}
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} {r.isSystem ? "(System)" : "(Custom)"}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="assign-expiry">
            Optional Expiration (Just-in-Time Access)
          </label>
          <input
            id="assign-expiry"
            type="datetime-local"
            className="input"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
        </div>
      </Modal>
    </AppShell>
  );
}
