/**
 * ============================================================================
 * FILE: backend/src/index.ts
 * PURPOSE: Standalone HTTP server entry point for `/Users/Zeus/Desktop/digitalstore/backend`.
 * ============================================================================
 */
import { serve } from "@hono/node-server";
import { createBackendApp } from "./app.js";
import { isSupabaseConfigured, loadBackendEnv } from "./config/env.js";

const env = loadBackendEnv();
const { app } = createBackendApp(env);

serve(
  {
    fetch: app.fetch,
    port: env.PORT,
  },
  (info) => {
    console.log(
      `[kromavault-backend] Auth server running at http://localhost:${info.port} (Supabase configured: ${isSupabaseConfigured(env)})`
    );
  }
);
