/**
 * ============================================================================
 * FILE: backend/src/routes/email.ts
 * PURPOSE: Scanner-safe Email Magic Link send + POST verification endpoints.
 *          Prevents link-prefetching bots from silently consuming magic links.
 * ============================================================================
 */
import crypto from "node:crypto";
import { Hono } from "hono";
import { z } from "zod";
import { isSupabaseConfigured, type BackendEnv } from "../config/env.js";
import { recordAuthAudit } from "../lib/audit.js";
import {
  clearAdminLoginTxCookie,
  clearAuthSessionCookies,
  decryptSensitiveJson,
  encryptSensitiveJson,
  readAdminLoginTxCookie,
  setAdminLoginTxCookie,
  setAuthSessionCookies,
  sha256HexString,
} from "../lib/cookies.js";
import type { AuthSecurityStore } from "../lib/rateLimit.js";
import {
  createSupabaseAnonClient,
  createSupabaseServiceClient,
} from "../lib/supabaseAdmin.js";
import { verifyTurnstileToken } from "../lib/turnstile.js";
import {
  EmailSchema,
  FullNameSchema,
  maskTarget,
} from "../lib/validators.js";
import {
  getClientIp,
  getHashedClientIp,
  isAdminAuthRequest,
  verifyAdminTargetEligible,
} from "../middleware/security.js";

const SendMagicLinkSchema = z.object({
  email: EmailSchema,
  fullName: FullNameSchema.optional(),
  turnstileToken: z.string().optional(),
  portal: z.enum(["store", "admin"]).optional(),
});

const VerifyMagicLinkSchema = z
  .object({
    tokenHash: z.string().min(10).optional(),
    type: z.enum(["magiclink", "email", "signup"]).default("magiclink"),
    accessToken: z.string().min(20).optional(),
    refreshToken: z.string().min(10).optional(),
    portal: z.enum(["store", "admin"]).optional(),
    txId: z.string().uuid().optional(),
  })
  .refine((v) => Boolean(v.tokenHash || (v.accessToken && v.refreshToken)), {
    message: "Missing verification token.",
  });

interface EncryptedAdminSessionPayload {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    role: "buyer" | "admin";
    fullName: string;
    email: string | null;
    phone: string | null;
    avatarUrl: string | null;
    providers: string[];
  };
}

export function createEmailAuthRoutes(
  env: BackendEnv,
  store: AuthSecurityStore
) {
  const router = new Hono();

  router.post("/magic-link", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const ipRate = await store.checkIpLimit(ipHash);
    if (!ipRate.allowed) {
      c.header("Retry-After", String(ipRate.retryAfterSeconds));
      return c.json({ error: ipRate.reason }, 429);
    }

    const rawBody = await c.req.json().catch(() => null);
    const parsed = SendMagicLinkSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json({ error: "Enter a valid email address." }, 400);
    }

    const turnstileOk = await verifyTurnstileToken(
      parsed.data.turnstileToken,
      getClientIp(c, env),
      env
    );
    if (!turnstileOk) {
      return c.json({ error: "Bot verification failed." }, 403);
    }

    const emailRate = await store.checkEmailMagicLinkLimit(parsed.data.email);
    if (!emailRate.allowed) {
      c.header("Retry-After", String(emailRate.retryAfterSeconds));
      return c.json({ error: emailRate.reason }, 429);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json(
        {
          error:
            "Backend auth is not configured with Supabase credentials yet. Add keys in backend/.env.",
          code: "AUTH_NOT_CONFIGURED",
        },
        503
      );
    }

    const isAdminPortal = isAdminAuthRequest(c, env, parsed.data.portal);
    if (isAdminPortal) {
      const eligible = await verifyAdminTargetEligible(env, {
        email: parsed.data.email,
      });
      if (!eligible) {
        await recordAuthAudit(env, {
          eventType: "admin_email_send_denied",
          targetMasked: maskTarget("email", parsed.data.email),
          ipHash,
          success: false,
          reason: "non_admin_target",
        });
        return c.json(
          {
            error:
              "Only verified admin accounts can request an Admin Portal login link.",
          },
          403
        );
      }
    }

    const anon = createSupabaseAnonClient(env);
    const { error } = await anon.auth.signInWithOtp({
      email: parsed.data.email,
      options: {
        shouldCreateUser: !isAdminPortal,
        emailRedirectTo: isAdminPortal
          ? `${env.ADMIN_ORIGIN}/auth/verify-email`
          : `${env.FRONTEND_ORIGIN}/auth/verify-email`,
        data: parsed.data.fullName
          ? { full_name: parsed.data.fullName }
          : undefined,
      },
    });

    if (error) {
      const errCode = (error as { code?: string; status?: number }).code ?? "";
      const errStatus = (error as { status?: number }).status ?? 500;
      const isEmailRateLimit =
        errStatus === 429 ||
        errCode === "over_email_send_rate_limit" ||
        error.message.toLowerCase().includes("rate limit");

      await recordAuthAudit(env, {
        eventType: "email_magic_link_send",
        targetMasked: maskTarget("email", parsed.data.email),
        ipHash,
        success: false,
        reason: isEmailRateLimit
          ? "supabase_email_rate_limit"
          : "email_provider_error",
      });

      if (isEmailRateLimit) {
        return c.json(
          {
            error:
              "Email rate limit exceeded (Supabase default allows 2 emails/hour). Wait a few minutes or configure Custom SMTP in Supabase.",
          },
          429
        );
      }

      return c.json(
        { error: "Unable to send sign-in email right now." },
        502
      );
    }

    await recordAuthAudit(env, {
      eventType: "email_magic_link_send",
      targetMasked: maskTarget("email", parsed.data.email),
      ipHash,
      success: true,
    });

    if (isAdminPortal) {
      const pollSecret = crypto.randomBytes(32).toString("base64url");
      const pollSecretHash = sha256HexString(pollSecret);
      const tx = await store.createAdminLoginTx(
        parsed.data.email,
        pollSecretHash
      );
      setAdminLoginTxCookie(c, env, {
        txId: tx.txId,
        pollSecret,
        email: parsed.data.email.trim().toLowerCase(),
        exp: tx.expiresAt,
      });

      return c.json({
        sent: true,
        awaitingDeviceApproval: true,
        cooldownSeconds: store.OTP_COOLDOWN_SECONDS,
      });
    }

    return c.json({
      sent: true,
      cooldownSeconds: store.OTP_COOLDOWN_SECONDS,
    });
  });

  // POST-only verification ensures corporate email scanners (GET) cannot burn links
  router.post("/verify", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const rawBody = await c.req.json().catch(() => null);
    const parsed = VerifyMagicLinkSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json({ error: "Invalid verification token." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json(
        {
          error: "Backend auth is not configured with Supabase credentials yet.",
          code: "AUTH_NOT_CONFIGURED",
        },
        503
      );
    }

    const anon = createSupabaseAnonClient(env);
    let sessionAccessToken: string | null = null;
    let sessionRefreshToken: string | null = null;
    let verifiedUser: {
      id: string;
      email?: string | null;
      phone?: string | null;
    } | null = null;

    if (parsed.data.tokenHash) {
      const { data, error } = await anon.auth.verifyOtp({
        token_hash: parsed.data.tokenHash,
        type: parsed.data.type,
      });
      if (!error && data.session && data.user) {
        sessionAccessToken = data.session.access_token;
        sessionRefreshToken = data.session.refresh_token;
        verifiedUser = data.user;
      }
    } else if (parsed.data.accessToken && parsed.data.refreshToken) {
      const { data, error } = await anon.auth.getUser(parsed.data.accessToken);
      if (!error && data.user) {
        sessionAccessToken = parsed.data.accessToken;
        sessionRefreshToken = parsed.data.refreshToken;
        verifiedUser = data.user;
      }
    }

    if (!sessionAccessToken || !sessionRefreshToken || !verifiedUser) {
      await recordAuthAudit(env, {
        eventType: "email_magic_link_verify",
        ipHash,
        success: false,
        reason: "invalid_or_expired_token",
      });
      return c.json(
        { error: "Magic link expired or already used. Request a new one." },
        401
      );
    }

    const admin = createSupabaseServiceClient(env);
    const { data: profile } = await admin
      .from("profiles")
      .select("role, full_name, avatar_url, status")
      .eq("id", verifiedUser.id)
      .maybeSingle();

    if (profile?.status === "suspended") {
      clearAuthSessionCookies(c, env);
      await recordAuthAudit(env, {
        eventType: "email_magic_link_verify",
        userId: verifiedUser.id,
        ipHash,
        success: false,
        reason: "account_suspended",
      });
      return c.json({ error: "This account has been suspended." }, 403);
    }

    const isAdminPortal = isAdminAuthRequest(c, env, parsed.data.portal);
    if (isAdminPortal && profile?.role !== "admin") {
      clearAuthSessionCookies(c, env);
      await recordAuthAudit(env, {
        eventType: "admin_email_verify_denied",
        userId: verifiedUser.id,
        ipHash,
        success: false,
        reason: "non_admin_role",
      });
      return c.json({ error: "Admin role required." }, 403);
    }

    const userPayload = {
      id: verifiedUser.id,
      role: (profile?.role === "admin" ? "admin" : "buyer") as "buyer" | "admin",
      fullName: profile?.full_name || "",
      email: verifiedUser.email ?? null,
      phone: verifiedUser.phone ?? null,
      avatarUrl: profile?.avatar_url ?? null,
      providers: ["email"],
    };

    // Cross-device admin approval: when laptop requested the link and phone verifies it,
    // pass the encrypted session to the waiting laptop WITHOUT logging the phone in.
    if (isAdminPortal && verifiedUser.email) {
      const callerTxCookie = readAdminLoginTxCookie(c, env);
      const pendingTx = await store.findPendingAdminLoginTx(
        parsed.data.txId,
        verifiedUser.email
      );

      if (pendingTx) {
        const isSameDevice =
          callerTxCookie !== null &&
          callerTxCookie.txId === pendingTx.txId &&
          callerTxCookie.email === pendingTx.emailNormalized;

        if (!isSameDevice) {
          const encryptedSession =
            encryptSensitiveJson<EncryptedAdminSessionPayload>(
              {
                accessToken: sessionAccessToken,
                refreshToken: sessionRefreshToken,
                user: userPayload,
              },
              env.AUTH_COOKIE_SECRET
            );

          const approved = await store.approveAdminLoginTx({
            txId: pendingTx.txId,
            email: verifiedUser.email,
            encryptedSession,
          });

          if (approved) {
            clearAuthSessionCookies(c, env);
            await recordAuthAudit(env, {
              eventType: "admin_cross_device_approved",
              userId: verifiedUser.id,
              targetMasked: maskTarget("email", verifiedUser.email),
              ipHash,
              success: true,
            });
            return c.json({
              approvedOnDevice: true,
              sameDevice: false,
              message:
                "Admin login approved. Return to your laptop — you can close this tab.",
            });
          }
        } else {
          await store.deleteAdminLoginTx(
            pendingTx.txId,
            pendingTx.emailNormalized
          );
          clearAdminLoginTxCookie(c, env);
        }
      }
    }

    setAuthSessionCookies(c, env, sessionAccessToken, sessionRefreshToken);

    await recordAuthAudit(env, {
      eventType: "email_magic_link_login",
      userId: verifiedUser.id,
      targetMasked: verifiedUser.email
        ? maskTarget("email", verifiedUser.email)
        : null,
      ipHash,
      success: true,
    });

    return c.json({
      sameDevice: true,
      user: userPayload,
    });
  });

  // Polled by the waiting laptop browser to claim its approved cross-device admin session
  router.get("/poll", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const txCookie = readAdminLoginTxCookie(c, env);
    if (!txCookie) {
      return c.json({ status: "expired" });
    }

    const result = await store.pollOrConsumeAdminLoginTx(
      txCookie.txId,
      sha256HexString(txCookie.pollSecret)
    );

    if (result.status === "pending") {
      return c.json({ status: "pending" });
    }

    clearAdminLoginTxCookie(c, env);

    if (result.status === "missing") {
      return c.json({ status: "expired" });
    }

    const session = decryptSensitiveJson<EncryptedAdminSessionPayload>(
      result.encryptedSession,
      env.AUTH_COOKIE_SECRET
    );
    if (!session || session.user.role !== "admin") {
      return c.json({ status: "expired" });
    }

    setAuthSessionCookies(c, env, session.accessToken, session.refreshToken);

    await recordAuthAudit(env, {
      eventType: "admin_cross_device_claimed",
      userId: session.user.id,
      targetMasked: session.user.email
        ? maskTarget("email", session.user.email)
        : null,
      ipHash,
      success: true,
    });

    return c.json({
      status: "approved",
      user: session.user,
    });
  });

  return router;
}
