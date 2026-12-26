"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  apiRequest,
  clearTokens,
  getAccessToken,
  setTokens,
  THEME_STORAGE_KEY,
} from "@/lib/api";

export interface AuthUser {
  id: string;
  organizationId: string | null;
  fullName: string;
  email: string;
  role: string;
  isActive?: boolean;
  lastLoginAt?: string | null;
}

export interface Organization {
  id: string;
  name: string;
  email: string;
  businessType: string;
  status: "ACTIVE" | "SUSPENDED";
  currency: string;
  timezone: string;
  dateFormat: string;
  taxRate: string;
  defaultUnit: string;
  logoUrl?: string | null;
  brandColor: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  organization: Organization | null;
  loading: boolean;
  theme: "light" | "dark";
  toggleTheme: () => void;
  login: (email: string, password: string) => Promise<AuthUser>;
  registerOrg: (payload: {
    organizationName: string;
    organizationEmail: string;
    businessType: string;
    currency: string;
    ownerName: string;
    ownerEmail: string;
    password: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") {
      setTheme(saved);
      document.documentElement.setAttribute("data-theme", saved);
      document.documentElement.classList.toggle("dark", saved === "dark");
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      document.documentElement.setAttribute("data-theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  const refreshSession = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setOrganization(null);
      setLoading(false);
      return;
    }

    try {
      const meRes = await apiRequest<{ success: true; data: AuthUser }>("/auth/me");
      setUser(meRes.data);

      if (meRes.data.organizationId) {
        try {
          const orgRes = await apiRequest<{ success: true; data: Organization }>(
            "/organizations/current",
          );
          setOrganization(orgRes.data);
        } catch {
          setOrganization(null);
        }
      } else {
        setOrganization(null);
      }
    } catch {
      clearTokens();
      setUser(null);
      setOrganization(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiRequest<{
        success: true;
        data: { user: AuthUser; accessToken: string; refreshToken: string };
      }>("/auth/login", {
        method: "POST",
        auth: false,
        body: JSON.stringify({ email, password }),
      });

      setTokens(res.data.accessToken, res.data.refreshToken);
      setUser(res.data.user);

      if (res.data.user.organizationId) {
        try {
          const orgRes = await apiRequest<{ success: true; data: Organization }>(
            "/organizations/current",
          );
          setOrganization(orgRes.data);
        } catch {
          setOrganization(null);
        }
      }

      return res.data.user;
    },
    [],
  );

  const registerOrg = useCallback(
    async (payload: {
      organizationName: string;
      organizationEmail: string;
      businessType: string;
      currency: string;
      ownerName: string;
      ownerEmail: string;
      password: string;
    }) => {
      const res = await apiRequest<{
        success: true;
        data: {
          organization: Organization;
          user: AuthUser;
          accessToken: string;
          refreshToken: string;
        };
      }>("/auth/register-org", {
        method: "POST",
        auth: false,
        body: JSON.stringify(payload),
      });

      setTokens(res.data.accessToken, res.data.refreshToken);
      setOrganization(res.data.organization);
      setUser(res.data.user);
      return res.data.user;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // Ignore network/token errors on logout
    } finally {
      clearTokens();
      setUser(null);
      setOrganization(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        loading,
        theme,
        toggleTheme,
        login,
        registerOrg,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
