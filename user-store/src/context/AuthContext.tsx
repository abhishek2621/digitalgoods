/**
 * ============================================================================
 * FILE: src/context/AuthContext.tsx
 * PURPOSE: Provides global authenticated buyer profile state hydrated from
 *          HttpOnly cookie session endpoint (`/api/auth/me`).
 *
 * MODIFY THIS FILE WHEN:
 * - Extending buyer session helper methods (e.g. post-login vault sync)
 *
 * DO NOT MODIFY HERE FOR:
 * - API endpoints or fetch payloads — edit src/services/authService.ts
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
  fetchAuthSession,
  logoutAllSessions,
  logoutSession,
  type AuthUser,
} from "@/services/authService";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  authConfigured: boolean;
  backendReachable: boolean;
  setUser: (user: AuthUser | null) => void;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authConfigured, setAuthConfigured] = useState(false);
  const [backendReachable, setBackendReachable] = useState(true);

  const refreshSession = useCallback(async () => {
    setIsLoading(true);
    const session = await fetchAuthSession();
    setUser(session.user);
    setAuthConfigured(session.authConfigured);
    setBackendReachable(session.backendReachable);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetchAuthSession().then((session) => {
      if (!active) return;
      setUser(session.user);
      setAuthConfigured(session.authConfigured);
      setBackendReachable(session.backendReachable);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutSession();
    } finally {
      setUser(null);
    }
  }, []);

  const logoutAll = useCallback(async () => {
    try {
      await logoutAllSessions();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      authConfigured,
      backendReachable,
      setUser,
      refreshSession,
      logout,
      logoutAll,
    }),
    [
      user,
      isLoading,
      authConfigured,
      backendReachable,
      refreshSession,
      logout,
      logoutAll,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
