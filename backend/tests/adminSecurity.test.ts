/**
 * ============================================================================
 * FILE: backend/tests/adminSecurity.test.ts
 * PURPOSE: Automated security tests for `/admin/*` role checks (`401`/`403`),
 *          CSRF Origin protection (`ADMIN_ORIGIN` allowed, untrusted blocked),
 *          and scoped promo code validation.
 * ============================================================================
 */
import { describe, expect, it } from "vitest";
import { Hono } from "hono";
import { createBackendApp } from "../src/app.js";
import { loadBackendEnv } from "../src/config/env.js";
import {
  isAdminAuthRequest,
  verifyAdminTargetEligible,
} from "../src/middleware/security.js";

describe("Admin Portal API & Role Security", () => {
  const env = loadBackendEnv({
    NODE_ENV: "production",
    FRONTEND_ORIGIN: "https://kromavault.store",
    ADMIN_ORIGIN: "https://admin.kromavault.store",
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_ANON_KEY: "anon-key-placeholder-0123456789abcdef",
    SUPABASE_SERVICE_ROLE_KEY: "service-role-placeholder-0123456789abcdef",
    AUTH_COOKIE_SECRET: "prod-secret-0123456789abcdef0123456789abcdef",
  });

  it("blocks unauthenticated requests across admin overview, catalog, orders, licenses, promos, and subscribers", async () => {
    const { app } = createBackendApp(env);

    for (const path of [
      "/admin/overview",
      "/admin/overview?range=7d",
      "/admin/catalog",
      "/admin/orders",
      "/admin/orders/ord-123",
      "/admin/licenses",
      "/admin/promos",
      "/admin/subscribers",
      "/admin/audit-logs",
      "/admin/customers",
      "/admin/settings",
    ]) {
      const res = await app.request(path, { method: "GET" });
      expect(res.status).toBe(401);
    }

    for (const postPath of [
      "/admin/catalog/bulk-active",
      "/admin/orders/ord-123/resend-receipt",
      "/admin/licenses/lic-123/reset-downloads",
      "/admin/customers/cust-123/status",
    ]) {
      const res = await app.request(postPath, {
        method: "POST",
        headers: {
          Origin: "https://admin.kromavault.store",
          "Content-Type": "application/json",
        },
        body: "{}",
      });
      expect(res.status).toBe(401);
    }
  });

  it("blocks untrusted cross-origin mutations with 403 CSRF check while trusting ADMIN_ORIGIN", async () => {
    const { app } = createBackendApp(env);

    const blocked = await app.request("/admin/promos/upsert", {
      method: "POST",
      headers: {
        Origin: "https://evil.attacker",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code: "HACK90", percentOff: 90, label: "Evil" }),
    });
    expect(blocked.status).toBe(403);

    // Trusted ADMIN_ORIGIN passes CSRF Origin check and hits auth guard (401 without session)
    const trustedUnauth = await app.request("/admin/promos/upsert", {
      method: "POST",
      headers: {
        Origin: "https://admin.kromavault.store",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code: "AVATAR25", percentOff: 25, label: "25% Off" }),
    });
    expect(trustedUnauth.status).toBe(401);

    const trustedDelete = await app.request("/admin/promos/AVATAR25", {
      method: "DELETE",
      headers: {
        Origin: "https://admin.kromavault.store",
      },
    });
    expect(trustedDelete.status).toBe(401);
  });

  it("blocks [TEMP-ADMIN-LOGIN] in production and when Supabase is configured, and allows it only in unconfigured dev/test", async () => {
    // 1. Blocked in production
    const prodApp = createBackendApp(env).app;
    const prodTry = await prodApp.request("/auth/dev-admin-login", {
      method: "POST",
      headers: { Origin: "https://admin.kromavault.store" },
    });
    expect(prodTry.status).toBe(403);

    // 2. Blocked in development when Supabase IS configured
    const configuredDevEnv = loadBackendEnv({
      NODE_ENV: "development",
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_ANON_KEY: "anon-key-placeholder-0123456789abcdef",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-placeholder-0123456789abcdef",
      AUTH_COOKIE_SECRET: "dev-secret-0123456789abcdef0123456789abcdef",
    });
    const configuredApp = createBackendApp(configuredDevEnv).app;
    const configuredTry = await configuredApp.request("/auth/dev-admin-login", {
      method: "POST",
      headers: { Origin: "http://localhost:3001" },
    });
    expect(configuredTry.status).toBe(403);

    // 3. Allowed in unconfigured local dev and authorizes /admin/overview cleanly
    const devEnv = loadBackendEnv({
      NODE_ENV: "development",
      AUTH_COOKIE_SECRET: "dev-secret-0123456789abcdef0123456789abcdef",
    });
    const devApp = createBackendApp(devEnv).app;
    const loginRes = await devApp.request("/auth/dev-admin-login", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3001",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        fullName: "Dev Operator",
        email: "op@kromavault.local",
      }),
    });
    expect(loginRes.status).toBe(200);
    const setCookie = loginRes.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("kv_temp_dev_admin=");

    const cookiePair = setCookie.split(";")[0];
    const overviewRes = await devApp.request("/admin/overview", {
      method: "GET",
      headers: { Cookie: cookiePair },
    });
    expect(overviewRes.status).toBe(200);
  });

  it("detects admin portal auth requests via Origin, Referer, or portal parameter", async () => {
    const probeApp = new Hono();
    probeApp.post("/probe", async (c) => {
      const body = (await c.req.json().catch(() => ({}))) as { portal?: string };
      return c.json({ isAdmin: isAdminAuthRequest(c, env, body.portal) });
    });

    const fromAdminOrigin = await probeApp.request("/probe", {
      method: "POST",
      headers: { Origin: "https://admin.kromavault.store", "Content-Type": "application/json" },
      body: JSON.stringify({ portal: "store" }),
    });
    expect((await fromAdminOrigin.json()).isAdmin).toBe(true);

    const fromAdminReferer = await probeApp.request("/probe", {
      method: "POST",
      headers: {
        Origin: "https://kromavault.store",
        Referer: "https://admin.kromavault.store/login",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });
    expect((await fromAdminReferer.json()).isAdmin).toBe(true);

    const fromExplicitPortal = await probeApp.request("/probe", {
      method: "POST",
      headers: { Origin: "https://kromavault.store", "Content-Type": "application/json" },
      body: JSON.stringify({ portal: "admin" }),
    });
    expect((await fromExplicitPortal.json()).isAdmin).toBe(true);

    const fromStoreOnly = await probeApp.request("/probe", {
      method: "POST",
      headers: {
        Origin: "https://kromavault.store",
        Referer: "https://kromavault.store/auth",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ portal: "store" }),
    });
    expect((await fromStoreOnly.json()).isAdmin).toBe(false);
  });

  it("rejects non-admin eligibility when Supabase is unconfigured and handles ADMIN_ORIGIN auth validation", async () => {
    const unconfiguredEnv = loadBackendEnv({ NODE_ENV: "development" });
    await expect(
      verifyAdminTargetEligible(unconfiguredEnv, { email: "anyone@example.com" })
    ).resolves.toBe(false);
    await expect(verifyAdminTargetEligible(env, {})).resolves.toBe(false);

    const devApp = createBackendApp(unconfiguredEnv).app;
    const unconfiguredRes = await devApp.request("/auth/email/magic-link", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3001",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: "admin@kromavault.store", portal: "admin" }),
    });
    expect(unconfiguredRes.status).toBe(503);

    const { app } = createBackendApp(env);
    const invalidEmailRes = await app.request("/auth/email/magic-link", {
      method: "POST",
      headers: {
        Origin: "https://admin.kromavault.store",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: "not-an-email", portal: "admin" }),
    });
    expect(invalidEmailRes.status).toBe(400);
  });
});
