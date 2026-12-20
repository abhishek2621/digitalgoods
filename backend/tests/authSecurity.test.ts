/**
 * ============================================================================
 * FILE: backend/tests/authSecurity.test.ts
 * PURPOSE: Automated security verification suite covering open-redirect blocking,
 *          E.164 validation, signed PKCE tampering, OTP brute-force lockout,
 *          anti-SMS-pumping cooldowns, CSRF origin checks, and security headers.
 * ============================================================================
 */
import { describe, expect, it } from "vitest";
import { createBackendApp } from "../src/app.js";
import { loadBackendEnv } from "../src/config/env.js";
import {
  decryptSensitiveJson,
  encryptSensitiveJson,
  sha256HexString,
  signPayload,
  verifySignedPayload,
} from "../src/lib/cookies.js";
import { createAuthSecurityStore } from "../src/lib/rateLimit.js";
import {
  maskTarget,
  normalizePhoneE164,
  sanitizeReturnPath,
} from "../src/lib/validators.js";

const TEST_ENV = loadBackendEnv({
  NODE_ENV: "test",
  PORT: "4000",
  FRONTEND_ORIGIN: "http://localhost:3000",
  AUTH_COOKIE_SECRET: "test-secret-key-at-least-32-characters-long-0001",
});

describe("Input validation & Open-Redirect defenses", () => {
  it("blocks external URLs, protocol-relative URLs, backslashes, and encoded bypasses", () => {
    expect(sanitizeReturnPath("https://evil.com")).toBe("/library");
    expect(sanitizeReturnPath("//evil.com/phish")).toBe("/library");
    expect(sanitizeReturnPath("/\\evil.com")).toBe("/library");
    expect(sanitizeReturnPath("/%2f%2fevil.com")).toBe("/library");
    expect(sanitizeReturnPath("javascript:alert(1)")).toBe("/library");
    expect(sanitizeReturnPath("/checkout?step=2")).toBe("/checkout?step=2");
    expect(sanitizeReturnPath("/explore?category=bundles")).toBe(
      "/explore?category=bundles"
    );
  });

  it("validates and normalizes phone numbers strictly to E.164", () => {
    expect(normalizePhoneE164("+91", "98765 43210")).toBe("+919876543210");
    expect(normalizePhoneE164("+1", "(415) 555-2671")).toBe("+14155552671");
    expect(normalizePhoneE164("+91", "123")).toBeNull();
    expect(normalizePhoneE164("91", "9876543210")).toBeNull();
  });

  it("masks phone numbers and emails for safe audit logging", () => {
    expect(maskTarget("phone", "+919876543210")).toBe("+91••••3210");
    expect(maskTarget("email", "creator@kromavault.store")).toBe(
      "cr***@kromavault.store"
    );
  });
});

describe("Cryptographic signed cookies & production config", () => {
  it("detects tampered HMAC-signed OAuth PKCE payloads", () => {
    const token = signPayload(
      { codeVerifier: "verifier123", returnTo: "/library" },
      TEST_ENV.AUTH_COOKIE_SECRET
    );
    const parsed = verifySignedPayload<{ codeVerifier: string }>(
      token,
      TEST_ENV.AUTH_COOKIE_SECRET
    );
    expect(parsed?.codeVerifier).toBe("verifier123");

    const tampered = `${token.slice(0, -3)}xxx`;
    expect(verifySignedPayload(tampered, TEST_ENV.AUTH_COOKIE_SECRET)).toBeNull();
    expect(verifySignedPayload(token, "wrong-secret-0000000000000000000000")).toBeNull();
  });

  it("fails fast in production when required auth secrets are missing", () => {
    expect(() =>
      loadBackendEnv({
        NODE_ENV: "production",
        FRONTEND_ORIGIN: "https://kromavault.store",
      })
    ).toThrow(/AUTH_COOKIE_SECRET/);
  });
});

describe("Rate limiting & OTP brute-force protection", () => {
  it("enforces 45s cooldown and 15-minute phone SMS send cap", async () => {
    const store = createAuthSecurityStore();
    const t0 = 1_700_000_000_000;
    const phone = "+919876543210";

    expect((await store.checkPhoneOtpSendLimit(phone, t0)).allowed).toBe(true);
    // Immediate retry within 45s blocked
    const fastRetry = await store.checkPhoneOtpSendLimit(phone, t0 + 10_000);
    expect(fastRetry.allowed).toBe(false);
    expect(fastRetry.retryAfterSeconds).toBeGreaterThan(30);

    // 2nd and 3rd sends spaced >45s apart succeed
    expect(
      (await store.checkPhoneOtpSendLimit(phone, t0 + 50_000)).allowed
    ).toBe(true);
    expect(
      (await store.checkPhoneOtpSendLimit(phone, t0 + 100_000)).allowed
    ).toBe(true);

    // 4th send within 15 min is blocked
    expect(
      (await store.checkPhoneOtpSendLimit(phone, t0 + 150_000)).allowed
    ).toBe(false);
  });

  it("locks OTP challenge after 5 wrong attempts and rejects cross-phone tampering", async () => {
    const store = createAuthSecurityStore();
    const t0 = 1_700_000_000_000;
    const phone = "+919876543210";
    const challenge = await store.createOtpChallenge(phone, t0);

    // Wrong phone cannot use another user's challengeId
    const crossPhone = await store.consumeOrFailOtpChallenge(
      challenge.id,
      "+919999999999",
      t0 + 1000
    );
    expect(crossPhone.ok).toBe(false);

    // 5 attempts allowed, 6th triggers lockout
    for (let i = 0; i < 5; i++) {
      expect(
        (await store.consumeOrFailOtpChallenge(challenge.id, phone, t0 + 2000 + i))
          .ok
      ).toBe(true);
    }
    const locked = await store.consumeOrFailOtpChallenge(
      challenge.id,
      phone,
      t0 + 3000
    );
    expect(locked.ok).toBe(false);
    if (!locked.ok) {
      expect(locked.status).toBe(429);
    }
  });

  it("executes distributed Upstash Redis REST pipelines when Redis env vars are configured", async () => {
    const kv = new Map<string, { val: string; ttl: number }>();
    const mockFetch: typeof fetch = async (_url, init) => {
      const cmds = JSON.parse(String(init?.body ?? "[]")) as (
        | string
        | number
      )[][];
      const out = cmds.map((cmd) => {
        const op = String(cmd[0]).toUpperCase();
        const key = String(cmd[1]);
        if (op === "GET") {
          return { result: kv.get(key)?.val ?? null };
        }
        if (op === "TTL") {
          return { result: kv.has(key) ? (kv.get(key)?.ttl ?? 45) : -2 };
        }
        if (op === "SET") {
          const val = String(cmd[2]);
          const ttl = cmd[3] === "EX" ? Number(cmd[4]) : 300;
          kv.set(key, { val, ttl });
          return { result: "OK" };
        }
        if (op === "INCR") {
          const next = Number(kv.get(key)?.val ?? "0") + 1;
          kv.set(key, { val: String(next), ttl: kv.get(key)?.ttl ?? 300 });
          return { result: next };
        }
        if (op === "EXPIRE") {
          const existing = kv.get(key);
          if (existing) existing.ttl = Number(cmd[2]);
          return { result: 1 };
        }
        return { result: null };
      });
      return new Response(JSON.stringify(out), { status: 200 });
    };

    const redisEnv = loadBackendEnv({
      NODE_ENV: "test",
      PORT: "4000",
      FRONTEND_ORIGIN: "http://localhost:3000",
      AUTH_COOKIE_SECRET: "test-secret-key-at-least-32-characters-long-0001",
      UPSTASH_REDIS_REST_URL: "https://us1-test.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "upstash-test-token-at-least-24-chars",
    });

    const store = createAuthSecurityStore({ env: redisEnv, fetchFn: mockFetch });
    expect(store.isRedisActive).toBe(true);

    // Phone cooldown via Redis
    expect((await store.checkPhoneOtpSendLimit("+919876543210")).allowed).toBe(
      true
    );
    expect((await store.checkPhoneOtpSendLimit("+919876543210")).allowed).toBe(
      false
    );

    // Distributed 5-attempt OTP lockout via Redis INCR
    const ch = await store.createOtpChallenge("+919876543210");
    for (let i = 0; i < 5; i++) {
      expect(
        (await store.consumeOrFailOtpChallenge(ch.id, "+919876543210")).ok
      ).toBe(true);
    }
    const locked = await store.consumeOrFailOtpChallenge(ch.id, "+919876543210");
    expect(locked.ok).toBe(false);
    if (!locked.ok) expect(locked.status).toBe(429);
  });
});

describe("HTTP CSRF Origin checks & security headers", () => {
  it("blocks state-changing POST requests from untrusted or missing origins", async () => {
    const { app } = createBackendApp(TEST_ENV);

    const evilOriginRes = await app.request("/auth/phone/send-otp", {
      method: "POST",
      headers: {
        Origin: "https://evil-attacker.example",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ countryCode: "+91", phone: "9876543210" }),
    });
    expect(evilOriginRes.status).toBe(403);

    const missingOriginRes = await app.request("/auth/logout", {
      method: "POST",
    });
    expect(missingOriginRes.status).toBe(403);
  });

  it("allows trusted storefront origin and attaches strict no-store security headers", async () => {
    const { app } = createBackendApp(TEST_ENV);

    const meRes = await app.request("/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.headers.get("x-content-type-options")).toBe("nosniff");
    expect(meRes.headers.get("x-frame-options")).toBe("DENY");
    expect(meRes.headers.get("cache-control")).toContain("no-store");

    const meJson = (await meRes.json()) as {
      user: unknown;
      authConfigured: boolean;
    };
    expect(meJson.user).toBeNull();
    expect(meJson.authConfigured).toBe(false);

    const sendRes = await app.request("/auth/phone/send-otp", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ countryCode: "+91", phone: "9876543210" }),
    });
    // Reaches Supabase configuration check cleanly (past CSRF, validation, and rate limit)
    expect(sendRes.status).toBe(503);
  });

  it("ignores spoofed X-Forwarded-For headers for IP rate limiting when TRUST_PROXY is false", async () => {
    const { app } = createBackendApp(TEST_ENV);

    for (let i = 0; i < 15; i++) {
      const res = await app.request("/auth/phone/send-otp", {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000",
          "X-Forwarded-For": `203.0.113.${i + 1}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          countryCode: "+91",
          phone: `98765432${String(10 + i)}`,
        }),
      });
      expect(res.status).toBe(503);
    }

    // 16th request with yet another spoofed X-Forwarded-For still hits IP limit (429)
    const blocked = await app.request("/auth/phone/send-otp", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "X-Forwarded-For": "198.51.100.99",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ countryCode: "+91", phone: "9876543210" }),
    });
    expect(blocked.status).toBe(429);
  });

  it("blocks phone OTP requests missing a Turnstile token when TURNSTILE_SECRET_KEY is configured", async () => {
    const turnstileEnv = loadBackendEnv({
      NODE_ENV: "test",
      PORT: "4000",
      FRONTEND_ORIGIN: "http://localhost:3000",
      AUTH_COOKIE_SECRET: "test-secret-key-at-least-32-characters-long-0001",
      TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
    });
    const { app } = createBackendApp(turnstileEnv);

    const missingBotToken = await app.request("/auth/phone/send-otp", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ countryCode: "+91", phone: "9876543210" }),
    });
    expect(missingBotToken.status).toBe(403);
  });

  it("deletes __Host- cookies safely with Secure attribute in NODE_ENV=production", async () => {
    const prodEnv = loadBackendEnv({
      NODE_ENV: "production",
      FRONTEND_ORIGIN: "https://digitalgoods.space",
      ADMIN_ORIGIN: "https://admin.digitalgoods.space",
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_ANON_KEY: "anon-key-placeholder-0123456789abcdef",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-placeholder-0123456789abcdef",
      AUTH_COOKIE_SECRET: "prod-secret-0123456789abcdef0123456789abcdef",
    });
    const { app } = createBackendApp(prodEnv);

    const logoutRes = await app.request("/auth/logout", {
      method: "POST",
      headers: { Origin: "https://digitalgoods.space" },
    });
    expect(logoutRes.status).toBe(200);
    const logoutCookies = logoutRes.headers.get("set-cookie") ?? "";
    expect(logoutCookies).toContain("__Host-kv_access=");
    expect(logoutCookies).toContain("Secure");

    const startRes = await app.request("/auth/google/start?next=/library", {
      method: "GET",
    });
    expect(startRes.status).toBe(302);
    const txCookie = (startRes.headers.get("set-cookie") ?? "").split(";")[0];

    const cbRes = await app.request("/auth/google/callback?code=dummy", {
      method: "GET",
      headers: { Cookie: txCookie },
    });
    // Reaches token exchange failure -> 302 redirect (NOT 500 __Host- cookie throw!)
    expect(cbRes.status).toBe(302);
    expect(cbRes.headers.get("location")).toContain("error=oauth_failed");
  });

  it("encrypts cross-device admin login sessions and enforces single-use secret polling", async () => {
    const secret = TEST_ENV.AUTH_COOKIE_SECRET;
    const payload = { accessToken: "acc-123", refreshToken: "ref-456" };
    const encrypted = encryptSensitiveJson(payload, secret);
    expect(decryptSensitiveJson<typeof payload>(encrypted, secret)).toEqual(
      payload
    );
    expect(
      decryptSensitiveJson<typeof payload>(encrypted, `${secret}-wrong`)
    ).toBeNull();
    expect(
      decryptSensitiveJson<typeof payload>(`${encrypted}x`, secret)
    ).toBeNull();

    const store = createAuthSecurityStore({ env: TEST_ENV });
    const pollHash = sha256HexString("laptop-only-secret-token");
    const wrongHash = sha256HexString("attacker-guessed-token");
    const tx = await store.createAdminLoginTx("Admin@DigitalGoods.space", pollHash);

    expect(
      (await store.pollOrConsumeAdminLoginTx(tx.txId, pollHash)).status
    ).toBe("pending");
    expect(
      (await store.pollOrConsumeAdminLoginTx(tx.txId, wrongHash)).status
    ).toBe("missing");

    // Approve by email without requiring query param `txId`
    const approved = await store.approveAdminLoginTx({
      email: "admin@digitalgoods.space",
      encryptedSession: encrypted,
    });
    expect(approved).toBe(true);

    const firstClaim = await store.pollOrConsumeAdminLoginTx(tx.txId, pollHash);
    expect(firstClaim.status).toBe("approved");
    if (firstClaim.status === "approved") {
      expect(
        decryptSensitiveJson<typeof payload>(
          firstClaim.encryptedSession,
          secret
        )
      ).toEqual(payload);
    }

    // Second poll must fail (single-use atomic consume)
    expect(
      (await store.pollOrConsumeAdminLoginTx(tx.txId, pollHash)).status
    ).toBe("missing");

    const { app } = createBackendApp(TEST_ENV);
    const pollNoCookie = await app.request("/auth/email/poll");
    expect(pollNoCookie.status).toBe(200);
    expect(await pollNoCookie.json()).toEqual({ status: "expired" });
  });
});
