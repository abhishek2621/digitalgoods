/**
 * ============================================================================
 * FILE: backend/src/lib/validators.ts
 * PURPOSE: Strict server-side input validation, E.164 phone normalization,
 *          PII masking for logs, and open-redirect sanitization.
 * ============================================================================
 */
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { z } from "zod";

export const EmailSchema = z.string().trim().toLowerCase().email();
export const FullNameSchema = z.string().trim().min(2).max(80);
export const OtpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "OTP must be a 6-digit numeric code");

export const CountryCodeSchema = z
  .string()
  .trim()
  .regex(/^\+\d{1,4}$/, "Invalid country dial code");

/**
 * Normalizes and cryptographically/structurally validates phone numbers to E.164.
 */
export function normalizePhoneE164(
  countryCode: string,
  rawPhone: string
): string | null {
  const codeCheck = CountryCodeSchema.safeParse(countryCode);
  if (!codeCheck.success) return null;

  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 6 || digits.length > 15) return null;

  const candidate = rawPhone.trim().startsWith("+")
    ? `+${digits}`
    : `${codeCheck.data}${digits}`;

  const parsed = parsePhoneNumberFromString(candidate);
  if (!parsed || !parsed.isValid()) {
    return null;
  }
  return parsed.number;
}

/**
 * Allows ONLY strict single-slash internal relative paths so attackers
 * cannot abuse `?next=//evil.com` or `https://evil.com` for open redirects.
 */
export function sanitizeReturnPath(
  rawPath: string | undefined | null,
  fallback = "/library"
): string {
  if (!rawPath) return fallback;
  const trimmed = rawPath.trim();

  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\\") ||
    trimmed.includes("://") ||
    /%2f%2f|%5c/i.test(trimmed) ||
    /[\x00-\x1f\x7f]/.test(trimmed)
  ) {
    return fallback;
  }

  return /^\/[a-zA-Z0-9\-._~/?=&%#]*$/.test(trimmed) ? trimmed : fallback;
}

/**
 * Masks sensitive phone numbers or emails before writing to logs or audit trails.
 */
export function maskTarget(channel: "phone" | "email", value: string): string {
  if (channel === "phone") {
    if (value.length <= 6) return "***";
    return `${value.slice(0, 3)}••••${value.slice(-4)}`;
  }
  const [local = "", domain = ""] = value.split("@");
  if (!domain) return "***";
  const prefix = local.slice(0, 2);
  return `${prefix}***@${domain}`;
}
