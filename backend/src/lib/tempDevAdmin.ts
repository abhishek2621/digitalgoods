/**
 * ============================================================================
 * FILE: backend/src/lib/tempDevAdmin.ts
 * PURPOSE: [TEMP-ADMIN-LOGIN] Removable development-only temporary admin session
 *          helper so `admin-portal/` can be previewed before Supabase Auth keys
 *          are configured. Automatically disables itself when `NODE_ENV === "production"`
 *          or once Supabase credentials exist in `.env`.
 *
 * TO REMOVE LATER:
 * - Delete this file and remove its calls from `security.ts` and `session.ts`.
 * ============================================================================
 */
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { isSupabaseConfigured, type BackendEnv } from "../config/env.js";
import type { AuthenticatedUser } from "../middleware/security.js";
import { signPayload, verifySignedPayload } from "./cookies.js";

const TEMP_DEV_ADMIN_COOKIE = "kv_temp_dev_admin";

interface TempDevAdminPayload {
  id: string;
  role: "admin";
  fullName: string;
  email: string;
  exp: number;
}

export function isTempDevAdminAllowed(env: BackendEnv): boolean {
  return env.NODE_ENV !== "production" && !isSupabaseConfigured(env);
}

export function setTempDevAdminCookie(
  c: Context,
  env: BackendEnv,
  input: { fullName: string; email: string }
): AuthenticatedUser {
  const payload: TempDevAdminPayload = {
    id: "temp-admin-dev",
    role: "admin",
    fullName: input.fullName,
    email: input.email,
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };

  const signed = signPayload(payload, env.AUTH_COOKIE_SECRET);
  setCookie(c, TEMP_DEV_ADMIN_COOKIE, signed, {
    httpOnly: true,
    secure: false,
    sameSite: "Lax",
    path: "/",
    maxAge: 12 * 60 * 60,
  });

  return {
    id: payload.id,
    role: "admin",
    fullName: payload.fullName,
    email: payload.email,
    phone: null,
    avatarUrl: null,
    providers: ["temp-dev"],
  };
}

export function readTempDevAdminUser(
  c: Context,
  env: BackendEnv
): AuthenticatedUser | null {
  if (!isTempDevAdminAllowed(env)) return null;

  const raw = getCookie(c, TEMP_DEV_ADMIN_COOKIE);
  const parsed = verifySignedPayload<TempDevAdminPayload>(
    raw,
    env.AUTH_COOKIE_SECRET
  );
  if (
    !parsed ||
    parsed.role !== "admin" ||
    typeof parsed.exp !== "number" ||
    parsed.exp <= Date.now()
  ) {
    return null;
  }

  return {
    id: parsed.id,
    role: "admin",
    fullName: parsed.fullName,
    email: parsed.email,
    phone: null,
    avatarUrl: null,
    providers: ["temp-dev"],
  };
}

export function clearTempDevAdminCookie(c: Context) {
  deleteCookie(c, TEMP_DEV_ADMIN_COOKIE, { path: "/" });
}
