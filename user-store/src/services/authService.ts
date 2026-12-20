/**
 * ============================================================================
 * FILE: src/services/authService.ts
 * PURPOSE: Same-origin frontend client for KromaVault's isolated `backend/`
 *          auth API (`/api/auth/*`). Never handles raw tokens or secrets; relies
 *          strictly on HttpOnly cookies managed by the backend.
 *
 * MODIFY THIS FILE WHEN:
 * - Adding new backend authentication routes (e.g., profile update or MFA)
 *
 * DO NOT MODIFY HERE FOR:
 * - Auth page layout or OTP input UI — edit src/components/auth/AuthPortalClient.tsx
 * - Global React auth state — edit src/context/AuthContext.tsx
 * ============================================================================
 */
"use client";

export interface AuthUser {
  id: string;
  role: "buyer" | "admin";
  fullName: string;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
  providers: string[];
}

export interface SessionResponse {
  user: AuthUser | null;
  authConfigured: boolean;
  backendReachable: boolean;
}

export class AuthApiError extends Error {
  status: number;
  code?: string;
  retryAfterSeconds?: number;

  constructor(
    message: string,
    status: number,
    code?: string,
    retryAfterSeconds?: number
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function postAuthJson<T>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AuthApiError(
      "Authentication backend is offline. Start backend/ server to continue.",
      503,
      "BACKEND_OFFLINE"
    );
  }

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    retryAfterSeconds?: number;
  } & T;

  if (!res.ok) {
    throw new AuthApiError(
      data.error ?? "Authentication request failed.",
      res.status,
      data.code,
      data.retryAfterSeconds
    );
  }

  return data;
}

export function getGoogleOAuthStartUrl(nextPath = "/"): string {
  const params = new URLSearchParams({ next: nextPath });
  return `/api/auth/google/start?${params.toString()}`;
}

export async function fetchAuthSession(): Promise<SessionResponse> {
  try {
    const res = await fetch("/api/auth/me", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) {
      return { user: null, authConfigured: false, backendReachable: false };
    }
    const data = (await res.json()) as {
      user?: AuthUser | null;
      authConfigured?: boolean;
    };
    return {
      user: data.user ?? null,
      authConfigured: Boolean(data.authConfigured),
      backendReachable: true,
    };
  } catch {
    return { user: null, authConfigured: false, backendReachable: false };
  }
}

export function sendPhoneOtp(payload: {
  countryCode: string;
  phone: string;
  turnstileToken?: string;
}) {
  return postAuthJson<{
    challengeId: string;
    cooldownSeconds: number;
    expiresInSeconds: number;
  }>("/api/auth/phone/send-otp", payload);
}

export function verifyPhoneOtp(payload: {
  challengeId: string;
  countryCode: string;
  phone: string;
  otp: string;
  fullName?: string;
}) {
  return postAuthJson<{ user: AuthUser }>("/api/auth/phone/verify-otp", payload);
}

export function sendEmailMagicLink(payload: {
  email: string;
  fullName?: string;
  turnstileToken?: string;
}) {
  return postAuthJson<{ sent: boolean; cooldownSeconds: number }>(
    "/api/auth/email/magic-link",
    payload
  );
}

export function verifyEmailMagicLink(payload: {
  tokenHash?: string;
  accessToken?: string;
  refreshToken?: string;
  type: "magiclink" | "email" | "signup";
}) {
  return postAuthJson<{ user: AuthUser }>("/api/auth/email/verify", payload);
}

export function logoutSession() {
  return postAuthJson<{ ok: boolean }>("/api/auth/logout", {});
}

export function logoutAllSessions() {
  return postAuthJson<{ ok: boolean }>("/api/auth/logout-all", {});
}
