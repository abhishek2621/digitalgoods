/**
 * ============================================================================
 * FILE: admin-portal/src/context/AdminAuthContext.tsx
 * PURPOSE: Hydrates and exposes authenticated Admin session state plus
 *          role check (`user.role === "admin"`) across the Admin Portal.
 * ============================================================================
 */
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  fetchAdminSession,
  logoutAdminSession,
  type AdminUser,
} from "@/services/adminService";

interface AdminAuthContextValue {
  user: AdminUser | null;
  isAdmin: boolean;
  isLoading: boolean;
  authConfigured: boolean;
  backendReachable: boolean;
  tempDevAdminAvailable: boolean;
  refreshSession: () => Promise<void>;
  setUser: (u: AdminUser | null) => void;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authConfigured, setAuthConfigured] = useState(false);
  const [backendReachable, setBackendReachable] = useState(true);
  const [tempDevAdminAvailable, setTempDevAdminAvailable] = useState(false);

  const refreshSession = useCallback(async () => {
    setIsLoading(true);
    const session = await fetchAdminSession();
    setUser(session.user);
    setAuthConfigured(session.authConfigured);
    setBackendReachable(session.backendReachable);
    setTempDevAdminAvailable(session.tempDevAdminAvailable);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminSession().then((session) => {
      if (!active) return;
      setUser(session.user);
      setAuthConfigured(session.authConfigured);
      setBackendReachable(session.backendReachable);
      setTempDevAdminAvailable(session.tempDevAdminAvailable);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutAdminSession();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      user,
      isAdmin: user?.role === "admin",
      isLoading,
      authConfigured,
      backendReachable,
      tempDevAdminAvailable,
      refreshSession,
      setUser,
      logout,
    }),
    [
      user,
      isLoading,
      authConfigured,
      backendReachable,
      tempDevAdminAvailable,
      refreshSession,
      logout,
    ]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }
  return ctx;
}
