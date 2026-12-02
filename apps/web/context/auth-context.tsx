"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AuthUser, SessionAuthInfo } from "@/types/zta";
import { ztaApi } from "@/lib/api";

const TOKEN_KEY = "zta_iam_session_token";
const USER_KEY = "zta_iam_session_user";
const DEMO_MODE_KEY = "zta_iam_demo_mode";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: "success" | "error" | "info" | "warning";
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  sessionAuth: SessionAuthInfo | null;
  isDemoMode: boolean;
  isLoading: boolean;
  apiOnline: boolean | null;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    displayName: string;
    username: string;
    email: string;
    password: string;
  }) => Promise<void>;
  enterDemoMode: () => void;
  logout: () => Promise<void>;
  refreshHealth: () => Promise<void>;
  pushToast: (toast: Omit<ToastItem, "id">) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_OPERATOR_USER: AuthUser = {
  id: "44444444-4444-4444-8444-444444444401",
  displayName: "Elena Vance (Demo Admin)",
  username: "sec_admin",
  email: "admin@example.com",
  status: "ACTIVE",
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [sessionAuth, setSessionAuth] = useState<SessionAuthInfo | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const res = await ztaApi.getHealth();
      setApiOnline(res.status === "healthy");
    } catch {
      setApiOnline(false);
    }
  }, []);

  useEffect(() => {
    void refreshHealth();

    const storedToken = window.localStorage.getItem(TOKEN_KEY);
    const storedUser = window.localStorage.getItem(USER_KEY);
    const storedDemo = window.localStorage.getItem(DEMO_MODE_KEY) === "true";

    if (storedToken) {
      ztaApi
        .getSession(storedToken)
        .then((res) => {
          setToken(storedToken);
          setSessionAuth(res.auth);
          setIsDemoMode(false);
          if (storedUser) {
            try {
              setUser(JSON.parse(storedUser) as AuthUser);
            } catch {
              setUser(null);
            }
          }
        })
        .catch(() => {
          window.localStorage.removeItem(TOKEN_KEY);
          window.localStorage.removeItem(USER_KEY);
          if (storedDemo) {
            setIsDemoMode(true);
            setUser(DEMO_OPERATOR_USER);
          }
        })
        .finally(() => setIsLoading(false));
      return;
    }

    if (storedDemo) {
      setIsDemoMode(true);
      setUser(DEMO_OPERATOR_USER);
    }
    setIsLoading(false);
  }, [refreshHealth]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await ztaApi.login({ email, password });
      const sessionRes = await ztaApi.getSession(res.token);
      window.localStorage.removeItem(DEMO_MODE_KEY);
      window.localStorage.setItem(TOKEN_KEY, res.token);
      window.localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      setToken(res.token);
      setUser(res.user);
      setSessionAuth(sessionRes.auth);
      setIsDemoMode(false);
      setApiOnline(true);
      pushToast({
        title: "Authenticated Session Established",
        description: `Signed in as ${res.user.displayName}`,
        tone: "success",
      });
    },
    [pushToast]
  );

  const register = useCallback(
    async (input: {
      displayName: string;
      username: string;
      email: string;
      password: string;
    }) => {
      await ztaApi.register(input);
      await login(input.email, input.password);
    },
    [login]
  );

  const enterDemoMode = useCallback(() => {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
    window.localStorage.setItem(DEMO_MODE_KEY, "true");
    setToken(null);
    setSessionAuth(null);
    setIsDemoMode(true);
    setUser(DEMO_OPERATOR_USER);
    pushToast({
      title: "Demo Preview Mode Active",
      description: "Simulated datasets are clearly labelled DEMO DATA.",
      tone: "info",
    });
  }, [pushToast]);

  const logout = useCallback(async () => {
    if (token) {
      try {
        await ztaApi.logout(token);
      } catch {
        // Session may already be expired or server offline.
      }
    }
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
    window.localStorage.removeItem(DEMO_MODE_KEY);
    setToken(null);
    setSessionAuth(null);
    setIsDemoMode(false);
    setUser(null);
    pushToast({
      title: "Session Terminated",
      description: "Your access token has been revoked.",
      tone: "info",
    });
  }, [token, pushToast]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      sessionAuth,
      isDemoMode,
      isLoading,
      apiOnline,
      login,
      register,
      enterDemoMode,
      logout,
      refreshHealth,
      pushToast,
    }),
    [
      user,
      token,
      sessionAuth,
      isDemoMode,
      isLoading,
      apiOnline,
      login,
      register,
      enterDemoMode,
      logout,
      refreshHealth,
      pushToast,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          style={{
            position: "fixed",
            bottom: 20,
            right: 20,
            zIndex: 100,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            maxWidth: 360,
          }}
        >
          {toasts.map((t) => {
            const border =
              t.tone === "success"
                ? "var(--status-allow-border)"
                : t.tone === "error"
                  ? "var(--status-deny-border)"
                  : t.tone === "warning"
                    ? "var(--status-warn-border)"
                    : "var(--accent-cyan-border)";
            return (
              <div
                key={t.id}
                className="panel animate-in"
                style={{
                  padding: "12px 15px",
                  borderColor: border,
                  background: "rgba(11, 17, 30, 0.96)",
                  backdropFilter: "blur(14px)",
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 600 }}>{t.title}</div>
                {t.description && (
                  <div
                    style={{
                      fontSize: 12,
                      color: "var(--text-secondary)",
                      marginTop: 2,
                    }}
                  >
                    {t.description}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
