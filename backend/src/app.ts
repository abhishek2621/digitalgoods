/**
 * ============================================================================
 * FILE: backend/src/app.ts
 * PURPOSE: Hono application factory assembling security headers, CSRF Origin
 *          checks, health endpoint, and all `/auth/*` route groups.
 * ============================================================================
 */
import { Hono } from "hono";
import type { BackendEnv } from "./config/env.js";
import { createAuthSecurityStore } from "./lib/rateLimit.js";
import {
  createCsrfOriginGuard,
  securityHeadersMiddleware,
} from "./middleware/security.js";
import { createAccountRoutes } from "./routes/account.js";
import { createAdminRoutes } from "./routes/admin.js";
import { createCatalogRoutes } from "./routes/catalog.js";
import { createDownloadRoutes } from "./routes/downloads.js";
import { createEmailAuthRoutes } from "./routes/email.js";
import { createGoogleAuthRoutes } from "./routes/google.js";
import { createNewsletterRoutes } from "./routes/newsletter.js";
import { createPaymentRoutes } from "./routes/payments.js";
import { createPhoneAuthRoutes } from "./routes/phone.js";
import { createSessionRoutes } from "./routes/session.js";

export function createBackendApp(env: BackendEnv) {
  const app = new Hono();
  const store = createAuthSecurityStore({ env });

  app.use("*", securityHeadersMiddleware);
  app.use("/auth/*", createCsrfOriginGuard(env));
  // Protect buyer payment endpoints with Origin CSRF guard while allowing server-to-server Razorpay webhook (HMAC-verified)
  app.use("/payments/razorpay/create-order", createCsrfOriginGuard(env));
  app.use("/payments/razorpay/verify", createCsrfOriginGuard(env));
  app.use("/payments/promo/*", createCsrfOriginGuard(env));
  app.use("/account/*", createCsrfOriginGuard(env));
  app.use("/downloads/*", createCsrfOriginGuard(env));
  app.use("/newsletter/*", createCsrfOriginGuard(env));
  app.use("/catalog/admin/*", createCsrfOriginGuard(env));
  app.use("/admin/*", createCsrfOriginGuard(env));

  app.get("/health", (c) =>
    c.json({ ok: true, service: "kromavault-auth-backend" })
  );

  app.route("/auth/google", createGoogleAuthRoutes(env));
  app.route("/auth/phone", createPhoneAuthRoutes(env, store));
  app.route("/auth/email", createEmailAuthRoutes(env, store));
  app.route("/auth", createSessionRoutes(env));
  app.route("/account", createAccountRoutes(env));
  app.route("/payments", createPaymentRoutes(env));
  app.route("/downloads", createDownloadRoutes(env, store));
  app.route("/catalog", createCatalogRoutes(env));
  app.route("/admin", createAdminRoutes(env));
  app.route("/newsletter", createNewsletterRoutes(env, store));

  return { app, store };
}
