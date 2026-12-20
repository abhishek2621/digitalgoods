/**
 * ============================================================================
 * FILE: backend/src/lib/supabaseAdmin.ts
 * PURPOSE: Creates server-only Supabase Auth & Database clients without
 *          persisting sessions in memory across distinct buyer requests.
 * ============================================================================
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { BackendEnv } from "../config/env.js";

export function createSupabaseAnonClient(env: BackendEnv): SupabaseClient {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export function createSupabaseServiceClient(env: BackendEnv): SupabaseClient {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
