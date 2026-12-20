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

export function getAdminLoginTxCookieName(env: BackendEnv): string {
  return env.NODE_ENV === "production" ? "__Host-kv_admin_tx" : "kv_admin_tx";
}

export interface AdminLoginTxCookiePayload {
  txId: string;
  pollSecret: string;
  email: string;
  exp: number;
}

export function setAdminLoginTxCookie(
  c: Context,
  env: BackendEnv,
  payload: AdminLoginTxCookiePayload
) {
  const token = signPayload<AdminLoginTxCookiePayload>(
    payload,
    env.AUTH_COOKIE_SECRET
  );
  setCookie(c, getAdminLoginTxCookieName(env), token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "Lax",
    path: "/",
    maxAge: 600, // 10 minutes
  });
}

export function readAdminLoginTxCookie(
  c: Context,
  env: BackendEnv
): AdminLoginTxCookiePayload | null {
  const raw = getCookie(c, getAdminLoginTxCookieName(env));
  const parsed = verifySignedPayload<AdminLoginTxCookiePayload>(
    raw,
    env.AUTH_COOKIE_SECRET
  );
  if (!parsed || Date.now() > parsed.exp) return null;
  return parsed;
}

export function clearAdminLoginTxCookie(c: Context, env: BackendEnv) {
  deleteCookie(c, getAdminLoginTxCookieName(env), {
    path: "/",
    secure: env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "Lax",
  });
}

function deriveEncryptionKey(secret: string): Buffer {
  return crypto.createHash("sha256").update(`kv-tx-enc:${secret}`).digest();
}

export function encryptSensitiveJson<T extends object>(
  payload: T,
  secret: string
): string {
  const key = deriveEncryptionKey(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptSensitiveJson<T>(
  raw: string | undefined | null,
  secret: string
): T | null {
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 3) return null;
  const [ivB64, tagB64, dataB64] = parts;
  if (!ivB64 || !tagB64 || !dataB64) return null;

  try {
    const key = deriveEncryptionKey(secret);
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(ivB64, "base64url")
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataB64, "base64url")),
      decipher.final(),
    ]);
    return JSON.parse(decrypted.toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function sha256HexString(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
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
