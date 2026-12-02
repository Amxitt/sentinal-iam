"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileCheck2,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  Shield,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { DataOriginBadge } from "@/components/ui/DataOriginBadge";
import { AccessPipelineDrawer } from "@/components/zt/AccessPipelineDrawer";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  section: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Security Overview",
    icon: <LayoutDashboard size={17} />,
    section: "Command Center",
  },
  {
    href: "/users",
    label: "Users & Identities",
    icon: <Users size={17} />,
    section: "Identity & Access",
  },
  {
    href: "/rbac",
    label: "RBAC & Permissions",
    icon: <KeyRound size={17} />,
    section: "Identity & Access",
  },
  {
    href: "/policies",
    label: "Access Policies",
    icon: <ShieldCheck size={17} />,
    section: "Zero Trust Engine",
  },
  {
    href: "/devices",
    label: "Device Trust",
    icon: <Cpu size={17} />,
    section: "Zero Trust Engine",
  },
  {
    href: "/sessions",
    label: "Active Sessions",
    icon: <Radio size={17} />,
    section: "Zero Trust Engine",
  },
  {
    href: "/audit",
    label: "Audit & Integrity",
    icon: <FileCheck2 size={17} />,
    section: "Compliance",
  },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, isDemoMode, isLoading, apiOnline, logout } = useAuth();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pipelineOpen, setPipelineOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !user && !isDemoMode) {
      router.replace("/login");
    }
  }, [isLoading, user, isDemoMode, router]);

  if (isLoading || (!user && !isDemoMode)) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: "var(--accent-cyan-dim)",
            border: "1px solid var(--accent-cyan-border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--accent-cyan)",
          }}
        >
          <Shield size={22} />
        </div>
        <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          Verifying Zero Trust session...
        </div>
      </div>
    );
  }

  const sections = ["Command Center", "Identity & Access", "Zero Trust Engine", "Compliance"];

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${mobileOpen ? "open" : ""}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside
        className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""}`}
        aria-label="Primary Navigation"
      >
        {/* Brand */}
        <div
          style={{
            height: "var(--topbar-height)",
            padding: collapsed ? "0 16px" : "0 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            borderBottom: "1px solid var(--border-subtle)",
          }}
        >
          <Link
            href="/"
            style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0 }}
          >
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                background: "linear-gradient(135deg, rgba(34,211,238,0.22), rgba(16,185,129,0.18))",
                border: "1px solid rgba(34,211,238,0.38)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#22d3ee",
                flexShrink: 0,
              }}
            >
              <Shield size={18} />
            </div>
            {!collapsed && (
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: 14.5,
                    letterSpacing: "-0.02em",
                    lineHeight: 1.1,
                  }}
                >
                  AegisZero
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 10,
                    color: "var(--text-muted)",
                    letterSpacing: "0.06em",
                    marginTop: 2,
                  }}
                >
                  ZTA-IAM CONTROL
                </div>
              </div>
            )}
          </Link>

          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => {
              if (mobileOpen) {
                setMobileOpen(false);
              } else {
                setCollapsed((c) => !c);
              }
            }}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            style={{ width: 28, height: 28 }}
          >
            {mobileOpen ? (
              <X size={16} />
            ) : collapsed ? (
              <ChevronRight size={15} />
            ) : (
              <ChevronLeft size={15} />
            )}
          </button>
        </div>

        {/* Nav Links */}
        <nav
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "14px 10px",
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          {sections.map((section) => {
            const items = NAV_ITEMS.filter((n) => n.section === section);
            return (
              <div key={section} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {!collapsed && (
                  <div
                    style={{
                      padding: "0 10px 4px",
                      fontSize: 10.5,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      color: "var(--text-muted)",
                    }}
                  >
                    {section}
                  </div>
                )}
                {items.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? item.label : undefined}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: collapsed ? "center" : "flex-start",
                        gap: 11,
                        padding: collapsed ? "10px 0" : "9px 12px",
                        borderRadius: 8,
                        fontSize: 13.5,
                        fontWeight: active ? 600 : 500,
                        color: active ? "#f1f5f9" : "var(--text-secondary)",
                        background: active
                          ? "linear-gradient(90deg, rgba(34,211,238,0.14), rgba(34,211,238,0.03))"
                          : "transparent",
                        border: active
                          ? "1px solid rgba(34,211,238,0.28)"
                          : "1px solid transparent",
                        transition: "all 0.14s ease",
                      }}
                    >
                      <span style={{ color: active ? "#22d3ee" : "inherit", display: "flex" }}>
                        {item.icon}
                      </span>
                      {!collapsed && <span>{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom Operator Card */}
        <div
          style={{
            padding: 12,
            borderTop: "1px solid var(--border-subtle)",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          {!collapsed && user && (
            <div
              style={{
                padding: "10px 12px",
                borderRadius: 10,
                background: "rgba(15, 23, 42, 0.7)",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {user.displayName}
                </span>
                <DataOriginBadge origin={token && !isDemoMode ? "live" : "demo"} label={token && !isDemoMode ? "LIVE" : "DEMO"} />
              </div>
              <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis" }}>
                {user.email}
              </div>
            </div>
          )}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            style={{ width: "100%", justifyContent: "center" }}
            title="Sign Out"
          >
            <LogOut size={14} />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      <div className={`main-viewport ${collapsed ? "collapsed" : ""}`}>
        <header className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <button
              type="button"
              className="btn btn-secondary btn-icon mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={17} />
            </button>
            <div style={{ minWidth: 0 }}>
              <h1
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  letterSpacing: "-0.015em",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {title}
              </h1>
              {subtitle && (
                <p
                  style={{
                    fontSize: 12,
                    color: "var(--text-muted)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            <div
              className="badge badge-neutral"
              title="Express Backend API Connectivity (/health)"
              style={{ gap: 7 }}
            >
              <span
                className="pulse-dot"
                style={{
                  background:
                    apiOnline === true
                      ? "#10b981"
                      : apiOnline === false
                        ? "#f43f5e"
                        : "#f59e0b",
                }}
              />
              <span className="mono" style={{ fontSize: 10.5 }}>
                API: {apiOnline === true ? "ONLINE" : apiOnline === false ? "OFFLINE" : "CHECKING"}
              </span>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setPipelineOpen(true)}
            >
              <Activity size={14} />
              <span>Access Simulator</span>
            </button>

            {actions}
          </div>
        </header>

        <main className="page-content animate-in">{children}</main>
      </div>

      <AccessPipelineDrawer
        open={pipelineOpen}
        onClose={() => setPipelineOpen(false)}
      />
    </div>
  );
}
