/**
 * ============================================================================
 * FILE: backend/src/lib/turnstile.ts
 * PURPOSE: Server-side Cloudflare Turnstile verification protecting Phone OTP
 *          and Magic Link endpoints from automated SMS-pumping bots.
 * ============================================================================
 */
import type { BackendEnv } from "../config/env.js";

export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp: string,
  env: BackendEnv
): Promise<boolean> {
  // When Turnstile is not yet configured in local dev, allow through cleanly.
  // In production, setting TURNSTILE_SECRET_KEY enforces mandatory verification.
  if (!env.TURNSTILE_SECRET_KEY) {
    return true;
  }

  if (!token || token.trim().length < 10) {
    return false;
  }

  try {
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          secret: env.TURNSTILE_SECRET_KEY,
          response: token.trim(),
          remoteip: remoteIp,
        }),
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
