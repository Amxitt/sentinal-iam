"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Edit3,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Shield,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { DataOriginBadge, DemoNoticeBanner } from "@/components/ui/DataOriginBadge";
import { Modal } from "@/components/ui/SlideOver";
import { useAuth } from "@/context/auth-context";
import { ApiError, ztaApi } from "@/lib/api";
import { DEMO_PERMISSIONS, DEMO_RESOURCES, DEMO_ROLES } from "@/lib/demo-data";
import type { RoleRecord } from "@/types/zta";

export default function RbacPage() {
  const { token, isDemoMode, pushToast } = useAuth();

  const [roles, setRoles] = useState<RoleRecord[]>(DEMO_ROLES);
  const [rolesOrigin, setRolesOrigin] = useState<"live" | "demo">("demo");
  const [selectedRoleId, setSelectedRoleId] = useState<string>(DEMO_ROLES[0]!.id);
  const [loading, setLoading] = useState(true);

  // Permission ID selection map for matrix
  const [selectedPermIds, setSelectedPermIds] = useState<string[]>([]);
  const [savingPerms, setSavingPerms] = useState(false);

  // Create / Edit Role Modal
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [roleBusy, setRoleBusy] = useState(false);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    if (!token || isDemoMode) {
      setRoles(DEMO_ROLES);
      setRolesOrigin("demo");
      setLoading(false);
      return;
    }

    try {
      const res = await ztaApi.getRoles(token);
      const liveRoles: RoleRecord[] = res.roles.map((r) => ({
        ...r,
        origin: "live",
      }));
      setRoles(liveRoles);
      setRolesOrigin("live");
      if (liveRoles[0] && !liveRoles.some((r) => r.id === selectedRoleId)) {
        setSelectedRoleId(liveRoles[0].id);
      }
    } catch (err) {
      setRoles(DEMO_ROLES);
      setRolesOrigin("demo");
      if (err instanceof ApiError && err.status === 403) {
        pushToast({
          title: "RBAC Read Restricted",
          description: "Your account lacks roles:READ permission. Showing DEMO DATA.",
          tone: "warning",
        });
      }
    } finally {
      setLoading(false);
    }
  }, [token, isDemoMode, selectedRoleId, pushToast]);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) ?? roles[0] ?? null,
    [roles, selectedRoleId]
  );

  useEffect(() => {
    if (!selectedRole) return;
    if (selectedRole.permissionIds) {
      setSelectedPermIds(selectedRole.permissionIds);
      return;
    }
    // Map seeded role defaults when live role record doesn't include full permissionIds array
    const demoMatch = DEMO_ROLES.find((d) => d.name === selectedRole.name);
    setSelectedPermIds(demoMatch?.permissionIds ?? []);
  }, [selectedRole]);

  const groupedPermissions = useMemo(() => {
    return DEMO_RESOURCES.map((res) => ({
      resource: res,
      permissions: DEMO_PERMISSIONS.filter((p) => p.resourceSlug === res.slug),
    }));
  }, []);

  const togglePermission = (permId: string) => {
    if (!selectedRole || selectedRole.isSystem) return;
    setSelectedPermIds((prev) =>
      prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId]
    );
  };

  const handleSaveRole = async () => {
    const normalized = roleName.trim().toUpperCase();
    if (!/^[A-Z][A-Z0-9_]{2,49}$/.test(normalized)) {
      pushToast({
        title: "Invalid Role Name",
        description: "Role name must match ^[A-Z][A-Z0-9_]*$ (3-50 uppercase chars).",
        tone: "error",
      });
      return;
    }

    setRoleBusy(true);
    try {
      if (editingRole) {
        if (token && !isDemoMode && rolesOrigin === "live") {
          const res = await ztaApi.updateRole(token, editingRole.id, {
            name: normalized,
            description: roleDescription.trim() || null,
          });
          setRoles((prev) =>
            prev.map((r) =>
              r.id === editingRole.id ? { ...r, ...res.role, origin: "live" } : r
            )
          );
          pushToast({
            title: "Role Updated",
            description: `PATCH /api/roles/${editingRole.id.slice(0, 8)} succeeded.`,
            tone: "success",
          });
        } else {
          setRoles((prev) =>
            prev.map((r) =>
              r.id === editingRole.id
                ? { ...r, name: normalized, description: roleDescription.trim() || null }
                : r
            )
          );
          pushToast({
            title: "Role Updated (DEMO DATA)",
            description: `Updated ${normalized} in local simulation.`,
            tone: "info",
          });
        }
      } else {
        if (token && !isDemoMode && rolesOrigin === "live") {
          const res = await ztaApi.createRole(token, {
            name: normalized,
            description: roleDescription.trim() || undefined,
          });
          const created: RoleRecord = {
            ...res.role,
            _count: { userRoles: 0, rolePermissions: 0 },
            permissionIds: [],
            origin: "live",
          };
          setRoles((prev) => [...prev, created]);
          setSelectedRoleId(created.id);
          pushToast({
            title: "Custom Role Created",
            description: `POST /api/roles created ${created.name}`,
            tone: "success",
          });
        } else {
          const created: RoleRecord = {
            id: `demo-role-${Date.now().toString(36)}`,
            name: normalized,
            description: roleDescription.trim() || null,
            isSystem: false,
            createdAt: new Date().toISOString(),
            _count: { userRoles: 0, rolePermissions: 0 },
            permissionIds: [],
            origin: "demo",
          };
          setRoles((prev) => [...prev, created]);
          setSelectedRoleId(created.id);
          pushToast({
            title: "Custom Role Created (DEMO DATA)",
            description: `Added ${created.name} locally.`,
            tone: "info",
          });
        }
      }
      setRoleModalOpen(false);
    } catch (err) {
      pushToast({
        title: "Role Save Failed",
        description: err instanceof ApiError ? err.message : "Operation failed",
        tone: "error",
      });
    } finally {
      setRoleBusy(false);
    }
  };

  const handleDeleteRole = async (role: RoleRecord) => {
    if (role.isSystem) return;
    try {
      if (token && !isDemoMode && rolesOrigin === "live") {
        await ztaApi.deleteRole(token, role.id);
        pushToast({
          title: "Role Deleted",
          description: `Deleted ${role.name} via DELETE /api/roles/${role.id.slice(0, 8)}`,
          tone: "success",
        });
      } else {
        pushToast({
          title: "Role Deleted (DEMO DATA)",
          description: `Removed ${role.name} from simulated roles`,
          tone: "info",
        });
      }
      setRoles((prev) => {
        const next = prev.filter((r) => r.id !== role.id);
        if (selectedRoleId === role.id && next[0]) {
          setSelectedRoleId(next[0].id);
        }
        return next;
      });
    } catch (err) {
      pushToast({
        title: "Cannot Delete Role",
        description: err instanceof ApiError ? err.message : "Deletion failed",
        tone: "error",
      });
    }
  };

  const handleSavePermissions = async () => {
    if (!selectedRole || selectedRole.isSystem) return;
    setSavingPerms(true);
    try {
      if (token && !isDemoMode && rolesOrigin === "live") {
        await ztaApi.setRolePermissions(token, selectedRole.id, selectedPermIds);
        pushToast({
          title: "Permissions Updated",
          description: `PUT /api/roles/${selectedRole.id.slice(0, 8)}/permissions saved.`,
          tone: "success",
        });
      } else {
        setRoles((prev) =>
          prev.map((r) =>
            r.id === selectedRole.id
              ? {
                  ...r,
                  permissionIds: selectedPermIds,
                  _count: {
                    userRoles: r._count?.userRoles ?? 0,
                    rolePermissions: selectedPermIds.length,
                  },
                }
              : r
          )
        );
        pushToast({
          title: "Permissions Updated (DEMO DATA)",
          description: `Bound ${selectedPermIds.length} permissions to ${selectedRole.name}`,
          tone: "info",
        });
      }
    } catch (err) {
      pushToast({
        title: "Permission Update Failed",
        description:
          err instanceof ApiError
            ? `${err.message} (Live API requires seeded PostgreSQL permission UUIDs)`
            : "Update failed",
        tone: "error",
      });
    } finally {
      setSavingPerms(false);
    }
  };

  return (
    <AppShell
      title="RBAC & Permissions"
      subtitle="Role definitions, system-role safeguards & resource permission matrix"
      actions={
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void loadRoles()}
            disabled={loading}
          >
            <RefreshCw size={13} />
            <span>Sync</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setEditingRole(null);
              setRoleName("");
              setRoleDescription("");
              setRoleModalOpen(true);
            }}
          >
            <Plus size={14} />
            <span>Create Role</span>
          </button>
        </div>
      }
    >
      {rolesOrigin === "demo" && (
        <DemoNoticeBanner
          title="Simulated RBAC Workspace"
          description="Roles are showing DEMO DATA. Sign in with roles:READ permission to manage live PostgreSQL roles via /api/roles."
        />
      )}

      <div className="grid-main-aside" style={{ gridTemplateColumns: "minmax(290px, 0.9fr) minmax(0, 1.8fr)" }}>
        {/* Left: Role List */}
        <div className="panel" style={{ alignSelf: "start" }}>
          <div className="panel-header">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <h2 style={{ fontSize: 15, fontWeight: 600 }}>Roles ({roles.length})</h2>
                <DataOriginBadge origin={rolesOrigin} />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                System roles are immutable by server policy
              </p>
            </div>
          </div>

          <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
            {roles.map((role) => {
              const isSelected = selectedRole?.id === role.id;
              return (
                <div
                  key={role.id}
                  onClick={() => setSelectedRoleId(role.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setSelectedRoleId(role.id);
                  }}
                  style={{
                    padding: "12px 14px",
                    borderRadius: 10,
                    cursor: "pointer",
                    background: isSelected
                      ? "rgba(34, 211, 238, 0.08)"
                      : "rgba(7, 11, 20, 0.65)",
                    border: isSelected
                      ? "1px solid rgba(34, 211, 238, 0.35)"
                      : "1px solid var(--border-subtle)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    transition: "all 0.14s ease",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <KeyRound size={14} color={isSelected ? "#22d3ee" : "#94a3b8"} />
                      <span className="mono" style={{ fontSize: 12.5, fontWeight: 600 }}>
                        {role.name}
                      </span>
                    </div>
                    {role.isSystem ? (
                      <span className="badge badge-neutral" style={{ fontSize: 10 }}>
                        <Lock size={10} /> SYSTEM
                      </span>
                    ) : (
                      <span className="badge badge-cyan" style={{ fontSize: 10 }}>
                        CUSTOM
                      </span>
                    )}
                  </div>

                  {role.description && (
                    <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      {role.description}
                    </p>
                  )}

                  <div
                    className="mono tabular"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontSize: 11,
                      color: "var(--text-muted)",
                    }}
                  >
                    <span>
                      {role._count?.userRoles ?? 0} users · {role._count?.rolePermissions ?? 0} perms
                    </span>

                    {!role.isSystem && (
                      <div style={{ display: "flex", gap: 4 }} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ padding: "3px 6px" }}
                          onClick={() => {
                            setEditingRole(role);
                            setRoleName(role.name);
                            setRoleDescription(role.description ?? "");
                            setRoleModalOpen(true);
                          }}
                          aria-label={`Edit ${role.name}`}
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          style={{ padding: "3px 6px" }}
                          onClick={() => void handleDeleteRole(role)}
                          aria-label={`Delete ${role.name}`}
                        >
                          <Trash2 size={13} color="#fb7185" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Permission Matrix */}
        <div className="panel">
          <div className="panel-header">
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h2 style={{ fontSize: 15, fontWeight: 600 }}>
                  Permission Matrix: <span className="mono">{selectedRole?.name ?? "—"}</span>
                </h2>
                <DataOriginBadge origin="demo" label="CATALOG: DEMO DATA" />
              </div>
              <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                {selectedRole?.isSystem
                  ? "System roles are protected by backend rule SYSTEM_ROLE_PROTECTED (read-only)."
                  : "Toggle resource:ACTION bindings and save via PUT /api/roles/:roleId/permissions."}
              </p>
            </div>

            {selectedRole && !selectedRole.isSystem && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={savingPerms}
                onClick={() => void handleSavePermissions()}
              >
                <Save size={13} />
                <span>{savingPerms ? "Saving..." : "Save Permissions"}</span>
              </button>
            )}
          </div>

          <div className="panel-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {groupedPermissions.map(({ resource, permissions }) => (
              <div
                key={resource.id}
                style={{
                  padding: "14px 16px",
                  borderRadius: 10,
                  background: "rgba(7, 11, 20, 0.72)",
                  border: "1px solid var(--border-subtle)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 14,
                }}
              >
                <div style={{ minWidth: 200 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Shield size={14} color="#22d3ee" />
                    <span style={{ fontWeight: 600, fontSize: 13.5 }}>{resource.name}</span>
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>
                    {resource.slug} · {resource.classification}
                  </div>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {permissions.map((perm) => {
                    const checked = selectedPermIds.includes(perm.id);
                    const locked = Boolean(selectedRole?.isSystem);
                    return (
                      <button
                        key={perm.id}
                        type="button"
                        disabled={locked}
                        onClick={() => togglePermission(perm.id)}
                        className="mono"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "6px 11px",
                          borderRadius: 7,
                          fontSize: 11.5,
                          fontWeight: 600,
                          cursor: locked ? "not-allowed" : "pointer",
                          background: checked
                            ? "rgba(16, 185, 129, 0.14)"
                            : "rgba(148, 163, 184, 0.06)",
                          border: checked
                            ? "1px solid rgba(16, 185, 129, 0.4)"
                            : "1px solid var(--border-subtle)",
                          color: checked ? "#34d399" : "var(--text-muted)",
                          opacity: locked && !checked ? 0.55 : 1,
                        }}
                      >
                        {checked && <Check size={12} />}
                        {perm.action}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create / Edit Role Modal */}
      <Modal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title={editingRole ? `Edit Role: ${editingRole.name}` : "Create Custom Role"}
        subtitle="Uppercase alphanumeric identifier with underscores (e.g. INCIDENT_RESPONDER)"
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setRoleModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={roleBusy}
              onClick={() => void handleSaveRole()}
            >
              {roleBusy ? "Saving..." : editingRole ? "Save Changes" : "Create Role"}
            </button>
          </>
        }
      >
        <div className="field">
          <label className="field-label" htmlFor="role-name-input">
            Role Name
          </label>
          <input
            id="role-name-input"
            className="input mono"
            placeholder="INCIDENT_RESPONDER"
            value={roleName}
            onChange={(e) => setRoleName(e.target.value.toUpperCase())}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="role-desc-input">
            Description
          </label>
          <textarea
            id="role-desc-input"
            className="textarea"
            rows={3}
            placeholder="Scope and security responsibilities for this role..."
            value={roleDescription}
            onChange={(e) => setRoleDescription(e.target.value)}
          />
        </div>
      </Modal>
    </AppShell>
  );
}
