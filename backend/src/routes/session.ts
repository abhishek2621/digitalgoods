/**
 * ============================================================================
 * FILE: backend/src/routes/session.ts
 * PURPOSE: Current session inspection (`/auth/me`), single-device logout,
 *          and global multi-device revocation (`/auth/logout-all`).
 * ============================================================================
 */
import { Hono } from "hono";
import { z } from "zod";
import {
  isRedisConfigured,
  isSupabaseConfigured,
  type BackendEnv,
} from "../config/env.js";
import { recordAuthAudit } from "../lib/audit.js";
import { clearAuthSessionCookies } from "../lib/cookies.js";
import { createSupabaseServiceClient } from "../lib/supabaseAdmin.js";
import {
  clearTempDevAdminCookie,
  isTempDevAdminAllowed,
  setTempDevAdminCookie,
} from "../lib/tempDevAdmin.js";
import {
  getHashedClientIp,
  resolveAuthenticatedUser,
} from "../middleware/security.js";

const TempDevLoginSchema = z.object({
  fullName: z.string().trim().min(2).max(80).default("Temporary Admin"),
  email: z.string().trim().email().default("admin@kromavault.local"),
});

export function createSessionRoutes(env: BackendEnv) {
  const router = new Hono();

  router.get("/me", async (c) => {
    const { user } = await resolveAuthenticatedUser(c, env);
    return c.json({
      user,
      authConfigured: isSupabaseConfigured(env),
      turnstileEnabled: Boolean(env.TURNSTILE_SECRET_KEY),
      redisConfigured: isRedisConfigured(env),
      tempDevAdminAvailable: isTempDevAdminAllowed(env),
    });
  });

  // [TEMP-ADMIN-LOGIN]: Removable dev-only admin login when Supabase isn't configured yet
  router.post("/dev-admin-login", async (c) => {
    if (!isTempDevAdminAllowed(env)) {
      return c.json(
        {
          error:
            "Temporary dev admin login is disabled when Supabase is configured or in production.",
        },
        403
      );
    }

    const rawBody = await c.req.json().catch(() => ({}));
    const parsed = TempDevLoginSchema.safeParse(rawBody);
    const input = parsed.success
      ? parsed.data
      : { fullName: "Temporary Admin", email: "admin@kromavault.local" };

    const user = setTempDevAdminCookie(c, env, input);
    return c.json({ ok: true, user });
  });

  router.post("/logout", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user, accessToken } = await resolveAuthenticatedUser(c, env);

    if (accessToken && isSupabaseConfigured(env)) {
      try {
        const admin = createSupabaseServiceClient(env);
        await admin.auth.admin.signOut(accessToken, "local");
      } catch {
        // Proceed clearing client cookies even if upstream session already expired
      }
    }

    clearAuthSessionCookies(c, env);
    clearTempDevAdminCookie(c);
    if (user) {
      await recordAuthAudit(env, {
        eventType: "logout",
        userId: user.id,
        ipHash,
        success: true,
      });
    }

    return c.json({ ok: true });
  });

  router.post("/logout-all", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user, accessToken } = await resolveAuthenticatedUser(c, env);

    if (!user || !accessToken) {
      clearAuthSessionCookies(c, env);
      return c.json({ error: "Not authenticated." }, 401);
    }

    if (isSupabaseConfigured(env)) {
      try {
        const admin = createSupabaseServiceClient(env);
        await admin.auth.admin.signOut(accessToken, "global");
      } catch {
        // Proceed clearing client cookies even if upstream revocation fails
      }
    }

    clearAuthSessionCookies(c, env);
    clearTempDevAdminCookie(c);
    await recordAuthAudit(env, {
      eventType: "logout_all_devices",
      userId: user.id,
      ipHash,
      success: true,
    });

    return c.json({ ok: true });
  });

  return router;
}
