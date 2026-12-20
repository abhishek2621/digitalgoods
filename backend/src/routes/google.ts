/**
 * ============================================================================
 * FILE: backend/src/routes/google.ts
 * PURPOSE: Server-side Google OAuth 2.0 PKCE initiation and callback handlers.
 *          Verifies PKCE code_verifier in signed HttpOnly cookie, checks verified
 *          email status, prevents open redirects, and issues HttpOnly cookies.
 * ============================================================================
 */
import crypto from "node:crypto";
import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { isSupabaseConfigured, type BackendEnv } from "../config/env.js";
import { recordAuthAudit } from "../lib/audit.js";
import {
  getOAuthTxCookieName,
  setAuthSessionCookies,
  signPayload,
  verifySignedPayload,
} from "../lib/cookies.js";
import { maskTarget, sanitizeReturnPath } from "../lib/validators.js";
import { createSupabaseServiceClient } from "../lib/supabaseAdmin.js";
import { getHashedClientIp } from "../middleware/security.js";

interface OAuthTransactionPayload {
  state: string;
  codeVerifier: string;
  returnTo: string;
  exp: number;
}

export function createGoogleAuthRoutes(env: BackendEnv) {
  const router = new Hono();

  router.get("/start", (c) => {
    const returnTo = sanitizeReturnPath(c.req.query("next"), "/library");
    if (!isSupabaseConfigured(env)) {
      return c.redirect(
        `${env.FRONTEND_ORIGIN}/login?error=auth_not_configured`
      );
    }

    const codeVerifier = crypto.randomBytes(32).toString("base64url");
    const codeChallenge = crypto
      .createHash("sha256")
      .update(codeVerifier)
      .digest("base64url");
    const state = crypto.randomBytes(24).toString("base64url");

    const txToken = signPayload<OAuthTransactionPayload>(
      {
        state,
        codeVerifier,
        returnTo,
        exp: Date.now() + 5 * 60 * 1000,
      },
      env.AUTH_COOKIE_SECRET
    );

    setCookie(c, getOAuthTxCookieName(env), txToken, {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "Lax",
      path: "/",
      maxAge: 300,
    });

    const callbackUrl = `${env.FRONTEND_ORIGIN}/api/auth/google/callback`;
    const authorizeUrl = new URL(`${env.SUPABASE_URL}/auth/v1/authorize`);
    authorizeUrl.searchParams.set("provider", "google");
    authorizeUrl.searchParams.set("redirect_to", callbackUrl);
    authorizeUrl.searchParams.set("code_challenge", codeChallenge);
    authorizeUrl.searchParams.set("code_challenge_method", "s256");

    return c.redirect(authorizeUrl.toString());
  });

  router.get("/callback", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const txCookieName = getOAuthTxCookieName(env);
    const rawTx = getCookie(c, txCookieName);
    deleteCookie(c, txCookieName, {
      path: "/",
      secure: env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: "Lax",
    });

    if (!isSupabaseConfigured(env)) {
      return c.redirect(
        `${env.FRONTEND_ORIGIN}/login?error=auth_not_configured`
      );
    }

    const tx = verifySignedPayload<OAuthTransactionPayload>(
      rawTx,
      env.AUTH_COOKIE_SECRET
    );

    if (!tx || Date.now() > tx.exp) {
      await recordAuthAudit(env, {
        eventType: "google_oauth_callback",
        ipHash,
        success: false,
        reason: "invalid_or_expired_pkce_cookie",
      });
      return c.redirect(`${env.FRONTEND_ORIGIN}/login?error=oauth_expired`);
    }

    const code = c.req.query("code");
    const oauthError = c.req.query("error");
    if (oauthError || !code) {
      await recordAuthAudit(env, {
        eventType: "google_oauth_callback",
        ipHash,
        success: false,
        reason: oauthError ?? "missing_auth_code",
      });
      return c.redirect(`${env.FRONTEND_ORIGIN}/login?error=oauth_cancelled`);
    }

    try {
      // Exchange authorization code + PKCE verifier server-to-server with Supabase Auth
      const tokenRes = await fetch(
        `${env.SUPABASE_URL}/auth/v1/token?grant_type=pkce`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: env.SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            auth_code: code,
            code_verifier: tx.codeVerifier,
          }),
          signal: AbortSignal.timeout(10000),
        }
      );

      if (!tokenRes.ok) {
        await recordAuthAudit(env, {
          eventType: "google_oauth_callback",
          ipHash,
          success: false,
          reason: "pkce_exchange_failed",
        });
        return c.redirect(`${env.FRONTEND_ORIGIN}/login?error=oauth_failed`);
      }

      const data = (await tokenRes.json()) as {
        access_token?: string;
        refresh_token?: string;
        user?: {
          id: string;
          email?: string;
          email_confirmed_at?: string;
        };
      };

      if (
        !data.access_token ||
        !data.refresh_token ||
        !data.user?.id ||
        !data.user.email_confirmed_at
      ) {
        await recordAuthAudit(env, {
          eventType: "google_oauth_callback",
          userId: data.user?.id,
          ipHash,
          success: false,
          reason: "unverified_google_email_or_missing_session",
        });
        return c.redirect(
          `${env.FRONTEND_ORIGIN}/login?error=email_unverified`
        );
      }

      const admin = createSupabaseServiceClient(env);
      const { data: profile } = await admin
        .from("profiles")
        .select("status")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profile?.status === "suspended") {
        await recordAuthAudit(env, {
          eventType: "google_oauth_callback",
          userId: data.user.id,
          ipHash,
          success: false,
          reason: "account_suspended",
        });
        return c.redirect(
          `${env.FRONTEND_ORIGIN}/login?error=account_suspended`
        );
      }

      setAuthSessionCookies(c, env, data.access_token, data.refresh_token);

      await recordAuthAudit(env, {
        eventType: "google_oauth_login",
        userId: data.user.id,
        targetMasked: data.user.email
          ? maskTarget("email", data.user.email)
          : null,
        ipHash,
        success: true,
      });

      const safeDest = sanitizeReturnPath(tx.returnTo, "/library");
      return c.redirect(`${env.FRONTEND_ORIGIN}${safeDest}`);
    } catch {
      await recordAuthAudit(env, {
        eventType: "google_oauth_callback",
        ipHash,
        success: false,
        reason: "unexpected_oauth_exception",
      });
      return c.redirect(`${env.FRONTEND_ORIGIN}/login?error=oauth_failed`);
    }
  });

  return router;
}
