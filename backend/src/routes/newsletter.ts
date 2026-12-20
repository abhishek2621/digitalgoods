/**
 * ============================================================================
 * FILE: backend/src/routes/newsletter.ts
 * PURPOSE: Privacy-locked PostgreSQL newsletter subscription & one-click token
 *          unsubscribe endpoints protected by CSRF Origin checks, rate limits,
 *          and Turnstile bot verification.
 * ============================================================================
 */
import crypto from "node:crypto";
import { Hono } from "hono";
import { z } from "zod";
import { isSupabaseConfigured, type BackendEnv } from "../config/env.js";
import { recordAuthAudit } from "../lib/audit.js";
import type { AuthSecurityStore } from "../lib/rateLimit.js";
import { createSupabaseServiceClient } from "../lib/supabaseAdmin.js";
import { verifyTurnstileToken } from "../lib/turnstile.js";
import { EmailSchema, maskTarget } from "../lib/validators.js";
import { getClientIp, getHashedClientIp } from "../middleware/security.js";

const SubscribeBodySchema = z.object({
  email: EmailSchema,
  source: z.string().trim().min(1).max(40).default("homepage"),
  turnstileToken: z.string().optional(),
});

const UnsubscribeBodySchema = z.object({
  token: z.string().trim().min(16).max(128),
});

export function createNewsletterRoutes(
  env: BackendEnv,
  store: AuthSecurityStore
) {
  const router = new Hono();

  router.post("/subscribe", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const ipRate = await store.checkIpLimit(ipHash);
    if (!ipRate.allowed) {
      c.header("Retry-After", String(ipRate.retryAfterSeconds));
      return c.json({ error: ipRate.reason }, 429);
    }

    const rawBody = await c.req.json().catch(() => null);
    const parsed = SubscribeBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json({ error: "Please enter a valid email address." }, 400);
    }

    const turnstileOk = await verifyTurnstileToken(
      parsed.data.turnstileToken,
      getClientIp(c, env),
      env
    );
    if (!turnstileOk) {
      return c.json({ error: "Bot verification failed." }, 403);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json(
        {
          error:
            "Newsletter database is not configured in backend/.env yet.",
          code: "NEWSLETTER_DB_NOT_CONFIGURED",
        },
        503
      );
    }

    const admin = createSupabaseServiceClient(env);
    const unsubscribeToken = crypto.randomBytes(24).toString("base64url");

    const { error } = await admin.from("newsletter_subscribers").upsert(
      {
        email: parsed.data.email,
        status: "subscribed",
        unsubscribe_token: unsubscribeToken,
        source: parsed.data.source,
        ip_hash: ipHash,
        subscribed_at: new Date().toISOString(),
        unsubscribed_at: null,
      },
      { onConflict: "email" }
    );

    if (error) {
      return c.json({ error: "Unable to save newsletter subscription." }, 500);
    }

    await recordAuthAudit(env, {
      eventType: "newsletter_subscribed",
      targetMasked: maskTarget("email", parsed.data.email),
      ipHash,
      success: true,
    });

    return c.json({
      subscribed: true,
      email: parsed.data.email,
    });
  });

  router.post("/unsubscribe", async (c) => {
    const rawBody = await c.req.json().catch(() => null);
    const parsed = UnsubscribeBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json({ error: "Valid unsubscribe token required." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json(
        {
          error: "Newsletter database is not configured in backend/.env yet.",
          code: "NEWSLETTER_DB_NOT_CONFIGURED",
        },
        503
      );
    }

    const admin = createSupabaseServiceClient(env);
    const { data, error } = await admin
      .from("newsletter_subscribers")
      .update({
        status: "unsubscribed",
        unsubscribed_at: new Date().toISOString(),
      })
      .eq("unsubscribe_token", parsed.data.token)
      .select("id")
      .maybeSingle();

    if (error) {
      return c.json({ error: "Unable to unsubscribe right now." }, 500);
    }
    if (!data) {
      return c.json({ error: "Unsubscribe token not found." }, 404);
    }

    return c.json({ unsubscribed: true });
  });

  return router;
}
