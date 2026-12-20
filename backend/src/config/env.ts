/**
 * ============================================================================
 * FILE: backend/src/config/env.ts
 * PURPOSE: Parses and validates backend security and Supabase environment
 *          variables with strict production secret checks.
 * ============================================================================
 */
import "dotenv/config";
import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  FRONTEND_ORIGIN: z.string().url().default("http://localhost:3000"),
  ADMIN_ORIGIN: z.string().url().default("http://localhost:3001"),
  TRUST_PROXY: z
    .enum(["true", "false"])
    .optional()
    .default("false")
    .transform((v) => v === "true"),
  SUPABASE_URL: z.string().optional().default(""),
  SUPABASE_ANON_KEY: z.string().optional().default(""),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),
  AUTH_COOKIE_SECRET: z.string().optional().default(""),
  TURNSTILE_SECRET_KEY: z.string().optional().default(""),
  UPSTASH_REDIS_REST_URL: z.string().optional().default(""),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional().default(""),
  RAZORPAY_KEY_ID: z.string().optional().default(""),
  RAZORPAY_KEY_SECRET: z.string().optional().default(""),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(""),
  STORAGE_PROVIDER: z.enum(["supabase", "r2"]).default("supabase"),
  PRIVATE_STORAGE_BUCKET: z.string().trim().min(1).default("vault-releases"),
  S3_ENDPOINT: z.string().optional().default(""),
  S3_REGION: z.string().trim().min(1).default("auto"),
  S3_ACCESS_KEY_ID: z.string().optional().default(""),
  S3_SECRET_ACCESS_KEY: z.string().optional().default(""),
  RESEND_API_KEY: z.string().optional().default(""),
  RECEIPT_FROM_EMAIL: z
    .string()
    .trim()
    .default("DigitalGoods Receipts <receipts@digitalgoods.space>"),
});

export interface BackendEnv {
  NODE_ENV: "development" | "test" | "production";
  PORT: number;
  FRONTEND_ORIGIN: string;
  ADMIN_ORIGIN: string;
  TRUST_PROXY: boolean;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  AUTH_COOKIE_SECRET: string;
  TURNSTILE_SECRET_KEY: string;
  UPSTASH_REDIS_REST_URL: string;
  UPSTASH_REDIS_REST_TOKEN: string;
  RAZORPAY_KEY_ID: string;
  RAZORPAY_KEY_SECRET: string;
  RAZORPAY_WEBHOOK_SECRET: string;
  STORAGE_PROVIDER: "supabase" | "r2";
  PRIVATE_STORAGE_BUCKET: string;
  S3_ENDPOINT: string;
  S3_REGION: string;
  S3_ACCESS_KEY_ID: string;
  S3_SECRET_ACCESS_KEY: string;
  RESEND_API_KEY: string;
  RECEIPT_FROM_EMAIL: string;
}

const DEV_EPHEMERAL_FALLBACK =
  "dev-only-ephemeral-secret-do-not-use-in-production-000000000000";

export function loadBackendEnv(
  raw: Record<string, string | undefined> = process.env
): BackendEnv {
  const parsed = EnvSchema.parse(raw);

  if (parsed.NODE_ENV === "production") {
    if (parsed.AUTH_COOKIE_SECRET.length < 32) {
      throw new Error(
        "FATAL: AUTH_COOKIE_SECRET must be at least 32 characters in production."
      );
    }
    if (
      !parsed.SUPABASE_URL.startsWith("https://") ||
      !parsed.SUPABASE_ANON_KEY ||
      !parsed.SUPABASE_SERVICE_ROLE_KEY
    ) {
      throw new Error(
        "FATAL: SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY are required in production."
      );
    }
  }

  return {
    ...parsed,
    FRONTEND_ORIGIN: parsed.FRONTEND_ORIGIN.trim().replace(/\/+$/, ""),
    ADMIN_ORIGIN: parsed.ADMIN_ORIGIN.trim().replace(/\/+$/, ""),
    AUTH_COOKIE_SECRET:
      parsed.AUTH_COOKIE_SECRET.length >= 32
        ? parsed.AUTH_COOKIE_SECRET
        : DEV_EPHEMERAL_FALLBACK,
  };
}

export function isSupabaseConfigured(env: BackendEnv): boolean {
  return (
    /^https?:\/\//.test(env.SUPABASE_URL) &&
    !env.SUPABASE_URL.includes("your-project-ref") &&
    env.SUPABASE_ANON_KEY.length > 20 &&
    env.SUPABASE_SERVICE_ROLE_KEY.length > 20
  );
}

export function isRazorpayConfigured(env: BackendEnv): boolean {
  return (
    env.RAZORPAY_KEY_ID.startsWith("rzp_") &&
    env.RAZORPAY_KEY_SECRET.length >= 16 &&
    env.RAZORPAY_WEBHOOK_SECRET.length >= 16
  );
}

export function isS3StorageConfigured(env: BackendEnv): boolean {
  return (
    env.STORAGE_PROVIDER === "r2" &&
    /^https:\/\//.test(env.S3_ENDPOINT) &&
    env.S3_ACCESS_KEY_ID.length >= 8 &&
    env.S3_SECRET_ACCESS_KEY.length >= 16
  );
}

export function isRedisConfigured(env: BackendEnv): boolean {
  return (
    /^https:\/\//.test(env.UPSTASH_REDIS_REST_URL) &&
    env.UPSTASH_REDIS_REST_TOKEN.length >= 16
  );
}
