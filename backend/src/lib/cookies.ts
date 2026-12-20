/**
 * ============================================================================
 * FILE: backend/src/lib/cookies.ts
 * PURPOSE: HttpOnly, SameSite=Lax cookie helpers + HMAC-SHA256 signed cookies
 *          for OAuth PKCE handshakes and zero-XSS session token transport.
 * ============================================================================
 */
import crypto from "node:crypto";
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { BackendEnv } from "../config/env.js";

export function getOAuthTxCookieName(env: BackendEnv): string {
  return env.NODE_ENV === "production" ? "__Host-kv_oauth_tx" : "kv_oauth_tx";
}

export function getSessionCookieNames(env: BackendEnv) {
  // __Host- prefix strictly requires HTTPS (`Secure: true`) and `Path: /`.
  const isProd = env.NODE_ENV === "production";
  return {
    access: isProd ? "__Host-kv_access" : "kv_access",
    refresh: isProd ? "__Host-kv_refresh" : "kv_refresh",
    secure: isProd,
  };
}

export function hashIpAddress(ip: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(ip)
    .digest("hex")
    .slice(0, 24);
}

export function signPayload<T extends object>(
  payload: T,
  secret: string
): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySignedPayload<T>(
  raw: string | undefined,
  secret: string
): T | null {
  if (!raw || !raw.includes(".")) return null;
  const [encoded, sig] = raw.split(".");
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return null;
  }

  try {
    return JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T;
  } catch {
    return null;
  }
}

export function setAuthSessionCookies(
  c: Context,
  env: BackendEnv,
  accessToken: string,
  refreshToken: string
) {
  const { access, refresh, secure } = getSessionCookieNames(env);

  setCookie(c, access, accessToken, {
    httpOnly: true,
    secure,
    sameSite: "Lax",
    path: "/",
    maxAge: 60 * 60, // 1 hour
  });

  setCookie(c, refresh, refreshToken, {
    httpOnly: true,
    secure,
    sameSite: "Lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export function clearAuthSessionCookies(c: Context, env: BackendEnv) {
  const { access, refresh, secure } = getSessionCookieNames(env);
  deleteCookie(c, access, { path: "/", secure, httpOnly: true, sameSite: "Lax" });
  deleteCookie(c, refresh, { path: "/", secure, httpOnly: true, sameSite: "Lax" });
}

export function readAuthSessionCookies(c: Context, env: BackendEnv) {
  const { access, refresh } = getSessionCookieNames(env);
  return {
    accessToken: getCookie(c, access) ?? null,
    refreshToken: getCookie(c, refresh) ?? null,
  };
}
