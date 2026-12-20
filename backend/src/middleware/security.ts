/**
 * ============================================================================
 * FILE: backend/src/middleware/security.ts
 * PURPOSE: HTTP security headers, CSRF Origin verification on mutating routes,
 *          client IP extraction, and HttpOnly cookie session resolver/rotator.
 * ============================================================================
 */
import type { Context, Next } from "hono";
import { isSupabaseConfigured, type BackendEnv } from "../config/env.js";
import { recordAuthAudit } from "../lib/audit.js";
import {
  clearAuthSessionCookies,
  hashIpAddress,
  readAuthSessionCookies,
  setAuthSessionCookies,
} from "../lib/cookies.js";
import {
  createSupabaseAnonClient,
  createSupabaseServiceClient,
} from "../lib/supabaseAdmin.js";
import { readTempDevAdminUser } from "../lib/tempDevAdmin.js";

export interface AuthenticatedUser {
  id: string;
  role: "buyer" | "admin";
  fullName: string;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
  providers: string[];
}

export function getClientIp(c: Context, env?: BackendEnv): string {
  // Only honor proxy-forwarded headers when running behind an explicitly trusted reverse proxy
  if (env?.TRUST_PROXY) {
    const xff = c.req.header("x-forwarded-for");
    if (xff) {
      const first = xff.split(",")[0]?.trim();
      if (first) return first;
    }
    const realIp = c.req.header("x-real-ip")?.trim();
    if (realIp) return realIp;
  }

  const incoming = (
    c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined
  )?.incoming;
  return incoming?.socket?.remoteAddress || "127.0.0.1";
}

export function getHashedClientIp(c: Context, env: BackendEnv): string {
  return hashIpAddress(getClientIp(c, env), env.AUTH_COOKIE_SECRET);
}

/**
 * Enforces baseline security headers and strict no-store caching on auth routes.
 */
export async function securityHeadersMiddleware(c: Context, next: Next) {
  await next();
  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  if (c.req.path.startsWith("/auth")) {
    c.header("Cache-Control", "no-store, no-cache, must-revalidate, private");
    c.header("Pragma", "no-cache");
  }
}

/**
 * Blocks Cross-Site Request Forgery (CSRF) by verifying the request `Origin`
 * (or `Referer` origin) matches the allowed storefront origin on state-changing routes.
 */
export function createCsrfOriginGuard(env: BackendEnv) {
  const allowedOrigins = new Set<string>([
    new URL(env.FRONTEND_ORIGIN).origin,
    new URL(env.ADMIN_ORIGIN).origin,
  ]);
  if (env.NODE_ENV !== "production") {
    allowedOrigins.add("http://localhost:3000");
    allowedOrigins.add("http://127.0.0.1:3000");
    allowedOrigins.add("http://localhost:3001");
    allowedOrigins.add("http://127.0.0.1:3001");
    allowedOrigins.add(`http://localhost:${env.PORT}`);
  }

  return async (c: Context, next: Next) => {
    const method = c.req.method.toUpperCase();
    if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
      await next();
      return;
    }

    const rawOrigin = c.req.header("origin")?.trim();
    const rawReferer = c.req.header("referer")?.trim();

    let requestOrigin: string | null = null;
    if (rawOrigin) {
      requestOrigin = rawOrigin;
    } else if (rawReferer) {
      try {
        requestOrigin = new URL(rawReferer).origin;
      } catch {
        requestOrigin = null;
      }
    }

    if (!requestOrigin || !allowedOrigins.has(requestOrigin)) {
      return c.json(
        {
          error: "Cross-origin or untrusted state-changing request blocked.",
          code: "CSRF_ORIGIN_BLOCKED",
        },
        403
      );
    }

    await next();
  };
}

/**
 * Shared admin role verification guard: enforces authenticated session (`401`)
 * and `role === "admin"` (`403` + audit log) on every Admin Portal endpoint.
 */
export async function requireAdminSession(
  c: Context,
  env: BackendEnv,
  deniedAuditEvent = "admin_endpoint_denied"
): Promise<{ user: AuthenticatedUser | null; denied?: Response }> {
  const ipHash = getHashedClientIp(c, env);
  const { user } = await resolveAuthenticatedUser(c, env);
  if (!user) {
    return {
      user: null,
      denied: c.json({ error: "Unauthorized" }, 401),
    };
  }
  if (user.role !== "admin") {
    await recordAuthAudit(env, {
      eventType: deniedAuditEvent,
      userId: user.id,
      ipHash,
      success: false,
      reason: "non_admin_role",
    });
    return {
      user: null,
      denied: c.json({ error: "Admin role required." }, 403),
    };
  }
  return { user };
}

/**
 * Returns true when an auth request originates from the Admin Portal origin
 * or explicitly requests the `admin` portal flow.
 */
export function isAdminAuthRequest(
  c: Context,
  env: BackendEnv,
  requestedPortal?: string
): boolean {
  if (requestedPortal === "admin") return true;
  const adminOrigin = new URL(env.ADMIN_ORIGIN).origin;
  const rawOrigin = c.req.header("origin")?.trim();
  if (rawOrigin === adminOrigin) return true;

  const rawReferer = c.req.header("referer")?.trim();
  if (rawReferer) {
    try {
      return new URL(rawReferer).origin === adminOrigin;
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Checks whether an email or E.164 phone belongs to an active `admin` profile
 * BEFORE dispatching an OTP SMS or Magic Link email from the Admin Portal.
 */
export async function verifyAdminTargetEligible(
  env: BackendEnv,
  target: { email?: string; phoneE164?: string }
): Promise<boolean> {
  if (!isSupabaseConfigured(env)) return false;

  const admin = createSupabaseServiceClient(env);
  let query = admin
    .from("profiles")
    .select("role, status")
    .eq("role", "admin")
    .eq("status", "active");

  if (target.email) {
    query = query.eq("email", target.email.trim().toLowerCase());
  } else if (target.phoneE164) {
    query = query.eq("phone_e164", target.phoneE164);
  } else {
    return false;
  }

  const { data, error } = await query.maybeSingle();
  if (error || !data) return false;
  return data.role === "admin" && data.status === "active";
}

/**
 * Resolves the authenticated buyer from HttpOnly session cookies, transparently
 * rotating near-expiry access tokens using the HttpOnly refresh cookie.
 */
export async function resolveAuthenticatedUser(
  c: Context,
  env: BackendEnv
): Promise<{ user: AuthenticatedUser | null; accessToken: string | null }> {
  if (!isSupabaseConfigured(env)) {
    const tempAdmin = readTempDevAdminUser(c, env);
    if (tempAdmin) {
      return { user: tempAdmin, accessToken: null };
    }
    return { user: null, accessToken: null };
  }

  const { accessToken, refreshToken } = readAuthSessionCookies(c, env);
  if (!accessToken && !refreshToken) {
    return { user: null, accessToken: null };
  }

  const anon = createSupabaseAnonClient(env);
  let activeAccessToken = accessToken;
  let sbUser = null;

  if (activeAccessToken) {
    const { data, error } = await anon.auth.getUser(activeAccessToken);
    if (!error && data.user) {
      sbUser = data.user;
    }
  }

  // Transparently rotate expired access token when a valid refresh cookie exists
  if (!sbUser && refreshToken) {
    const { data, error } = await anon.auth.refreshSession({
      refresh_token: refreshToken,
    });
    if (!error && data.session && data.user) {
      activeAccessToken = data.session.access_token;
      sbUser = data.user;
      setAuthSessionCookies(
        c,
        env,
        data.session.access_token,
        data.session.refresh_token
      );
    }
  }

  if (!sbUser || !activeAccessToken) {
    clearAuthSessionCookies(c, env);
    return { user: null, accessToken: null };
  }

  // Read authoritative role & suspension status from `public.profiles`
  const admin = createSupabaseServiceClient(env);
  const { data: profile } = await admin
    .from("profiles")
    .select("role, full_name, avatar_url, status")
    .eq("id", sbUser.id)
    .maybeSingle();

  if (profile?.status === "suspended") {
    clearAuthSessionCookies(c, env);
    return { user: null, accessToken: null };
  }

  const meta = sbUser.user_metadata ?? {};
  const providers = Array.isArray(sbUser.app_metadata?.providers)
    ? (sbUser.app_metadata.providers as string[])
    : [];

  return {
    accessToken: activeAccessToken,
    user: {
      id: sbUser.id,
      role: profile?.role === "admin" ? "admin" : "buyer",
      fullName:
        profile?.full_name ||
        (typeof meta.full_name === "string" ? meta.full_name : "") ||
        (typeof meta.name === "string" ? meta.name : "") ||
        "",
      email: sbUser.email ?? null,
      phone: sbUser.phone ?? null,
      avatarUrl:
        profile?.avatar_url ||
        (typeof meta.avatar_url === "string" ? meta.avatar_url : null),
      providers,
    },
  };
}
