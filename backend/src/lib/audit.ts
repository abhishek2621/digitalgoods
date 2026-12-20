/**
 * ============================================================================
 * FILE: backend/src/lib/audit.ts
 * PURPOSE: Records masked security audit events into `public.auth_audit_logs`
 *          when Supabase is configured (or safe structured console output).
 * ============================================================================
 */
import { isSupabaseConfigured, type BackendEnv } from "../config/env.js";
import { createSupabaseServiceClient } from "./supabaseAdmin.js";

export interface AuditLogInput {
  eventType: string;
  userId?: string | null;
  targetMasked?: string | null;
  ipHash?: string | null;
  success: boolean;
  reason?: string | null;
}

export async function recordAuthAudit(
  env: BackendEnv,
  entry: AuditLogInput
): Promise<void> {
  if (!isSupabaseConfigured(env)) {
    return;
  }

  try {
    const admin = createSupabaseServiceClient(env);
    await admin.from("auth_audit_logs").insert({
      event_type: entry.eventType,
      user_id: entry.userId ?? null,
      target_masked: entry.targetMasked ?? null,
      ip_hash: entry.ipHash ?? null,
      success: entry.success,
      reason: entry.reason ?? null,
    });
  } catch {
    // Audit write failures must never crash auth flows or leak raw secrets
  }
}
