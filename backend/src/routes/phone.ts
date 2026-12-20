/**
 * ============================================================================
 * FILE: backend/src/routes/phone.ts
 * PURPOSE: Server-side Phone Number OTP endpoints (MSG91 / Twilio via Supabase)
 *          protected by Turnstile, E.164 normalization, multi-tier rate limits,
 *          and atomic single-use 5-attempt challenge verification.
 * ============================================================================
 */
import { Hono } from "hono";
import { z } from "zod";
import { isSupabaseConfigured, type BackendEnv } from "../config/env.js";
import { recordAuthAudit } from "../lib/audit.js";
import { clearAuthSessionCookies, setAuthSessionCookies } from "../lib/cookies.js";
import type { AuthSecurityStore } from "../lib/rateLimit.js";
import {
  createSupabaseAnonClient,
  createSupabaseServiceClient,
} from "../lib/supabaseAdmin.js";
import { verifyTurnstileToken } from "../lib/turnstile.js";
import {
  FullNameSchema,
  OtpCodeSchema,
  maskTarget,
  normalizePhoneE164,
} from "../lib/validators.js";
import {
  getClientIp,
  getHashedClientIp,
  isAdminAuthRequest,
  verifyAdminTargetEligible,
} from "../middleware/security.js";

const SendOtpBodySchema = z.object({
  countryCode: z.string().trim(),
  phone: z.string().trim(),
  turnstileToken: z.string().optional(),
  portal: z.enum(["store", "admin"]).optional(),
});

const VerifyOtpBodySchema = z.object({
  challengeId: z.string().uuid(),
  countryCode: z.string().trim(),
  phone: z.string().trim(),
  otp: OtpCodeSchema,
  fullName: FullNameSchema.optional(),
  portal: z.enum(["store", "admin"]).optional(),
});

export function createPhoneAuthRoutes(
  env: BackendEnv,
  store: AuthSecurityStore
) {
  const router = new Hono();

  router.post("/send-otp", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const ipRate = await store.checkIpLimit(ipHash);
    if (!ipRate.allowed) {
      c.header("Retry-After", String(ipRate.retryAfterSeconds));
      return c.json(
        { error: ipRate.reason, retryAfterSeconds: ipRate.retryAfterSeconds },
        429
      );
    }

    const rawBody = await c.req.json().catch(() => null);
    const parsed = SendOtpBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json(
        { error: "Invalid phone request payload." },
        400
      );
    }

    const turnstileOk = await verifyTurnstileToken(
      parsed.data.turnstileToken,
      getClientIp(c, env),
      env
    );
    if (!turnstileOk) {
      await recordAuthAudit(env, {
        eventType: "phone_otp_send",
        ipHash,
        success: false,
        reason: "turnstile_failed",
      });
      return c.json(
        { error: "Bot verification failed. Please refresh and retry." },
        403
      );
    }

    const phoneE164 = normalizePhoneE164(
      parsed.data.countryCode,
      parsed.data.phone
    );
    if (!phoneE164) {
      return c.json(
        { error: "Enter a valid phone number with country code." },
        400
      );
    }

    const phoneRate = await store.checkPhoneOtpSendLimit(phoneE164);
    if (!phoneRate.allowed) {
      c.header("Retry-After", String(phoneRate.retryAfterSeconds));
      await recordAuthAudit(env, {
        eventType: "phone_otp_send",
        targetMasked: maskTarget("phone", phoneE164),
        ipHash,
        success: false,
        reason: "rate_limited",
      });
      return c.json(
        {
          error: phoneRate.reason,
          retryAfterSeconds: phoneRate.retryAfterSeconds,
        },
        429
      );
    }

    if (!isSupabaseConfigured(env)) {
      return c.json(
        {
          error:
            "Backend auth is not configured with Supabase credentials yet. Add SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in backend/.env.",
          code: "AUTH_NOT_CONFIGURED",
        },
        503
      );
    }

    const isAdminPortal = isAdminAuthRequest(c, env, parsed.data.portal);
    if (isAdminPortal) {
      const eligible = await verifyAdminTargetEligible(env, { phoneE164 });
      if (!eligible) {
        await recordAuthAudit(env, {
          eventType: "admin_phone_otp_send_denied",
          targetMasked: maskTarget("phone", phoneE164),
          ipHash,
          success: false,
          reason: "non_admin_target",
        });
        return c.json(
          {
            error:
              "Only verified admin accounts can request an Admin Portal OTP.",
          },
          403
        );
      }
    }

    const anon = createSupabaseAnonClient(env);
    const { error } = await anon.auth.signInWithOtp({
      phone: phoneE164,
      options: { shouldCreateUser: !isAdminPortal },
    });

    if (error) {
      await recordAuthAudit(env, {
        eventType: "phone_otp_send",
        targetMasked: maskTarget("phone", phoneE164),
        ipHash,
        success: false,
        reason: "sms_provider_error",
      });
      return c.json(
        { error: "Unable to dispatch verification SMS right now." },
        502
      );
    }

    const challenge = await store.createOtpChallenge(phoneE164);
    await recordAuthAudit(env, {
      eventType: "phone_otp_send",
      targetMasked: maskTarget("phone", phoneE164),
      ipHash,
      success: true,
    });

    return c.json({
      challengeId: challenge.id,
      cooldownSeconds: store.OTP_COOLDOWN_SECONDS,
      expiresInSeconds: store.OTP_TTL_SECONDS,
    });
  });

  router.post("/verify-otp", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const ipRate = await store.checkIpLimit(ipHash);
    if (!ipRate.allowed) {
      c.header("Retry-After", String(ipRate.retryAfterSeconds));
      return c.json({ error: ipRate.reason }, 429);
    }

    const rawBody = await c.req.json().catch(() => null);
    const parsed = VerifyOtpBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json(
        { error: "Enter a valid 6-digit OTP verification code." },
        400
      );
    }

    const phoneE164 = normalizePhoneE164(
      parsed.data.countryCode,
      parsed.data.phone
    );
    if (!phoneE164) {
      return c.json({ error: "Invalid phone number." }, 400);
    }

    const gate = await store.consumeOrFailOtpChallenge(
      parsed.data.challengeId,
      phoneE164
    );
    if (!gate.ok) {
      await recordAuthAudit(env, {
        eventType: "phone_otp_verify",
        targetMasked: maskTarget("phone", phoneE164),
        ipHash,
        success: false,
        reason: gate.reason,
      });
      return c.json({ error: gate.reason }, gate.status);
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
    const { data, error } = await anon.auth.verifyOtp({
      phone: phoneE164,
      token: parsed.data.otp,
      type: "sms",
    });

    if (error || !data.session || !data.user) {
      await recordAuthAudit(env, {
        eventType: "phone_otp_verify",
        targetMasked: maskTarget("phone", phoneE164),
        ipHash,
        success: false,
        reason: "invalid_otp",
      });
      const remaining = Math.max(
        0,
        store.OTP_MAX_ATTEMPTS - gate.record.attempts
      );
      return c.json(
        {
          error:
            remaining > 0
              ? `Incorrect OTP code (${remaining} attempts left).`
              : "Too many incorrect attempts. Please request a new OTP.",
        },
        401
      );
    }

    await store.markChallengeConsumed(parsed.data.challengeId);

    const admin = createSupabaseServiceClient(env);
    if (parsed.data.fullName) {
      await admin
        .from("profiles")
        .update({ full_name: parsed.data.fullName })
        .eq("id", data.user.id);
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("role, full_name, avatar_url, status")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profile?.status === "suspended") {
      clearAuthSessionCookies(c, env);
      await recordAuthAudit(env, {
        eventType: "phone_otp_verify",
        userId: data.user.id,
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
        eventType: "admin_phone_verify_denied",
        userId: data.user.id,
        ipHash,
        success: false,
        reason: "non_admin_role",
      });
      return c.json({ error: "Admin role required." }, 403);
    }

    setAuthSessionCookies(
      c,
      env,
      data.session.access_token,
      data.session.refresh_token
    );

    await recordAuthAudit(env, {
      eventType: "phone_otp_login",
      userId: data.user.id,
      targetMasked: maskTarget("phone", phoneE164),
      ipHash,
      success: true,
    });

    return c.json({
      user: {
        id: data.user.id,
        role: profile?.role === "admin" ? "admin" : "buyer",
        fullName: profile?.full_name || parsed.data.fullName || "",
        email: data.user.email ?? null,
        phone: data.user.phone ?? phoneE164,
        avatarUrl: profile?.avatar_url ?? null,
        providers: ["phone"],
      },
    });
  });

  return router;
}
