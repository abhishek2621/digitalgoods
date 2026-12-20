-- ============================================================================
-- FILE: backend/supabase/migrations/006_service_role_grants.sql
-- PURPOSE: Ensures Supabase `service_role` holds full table, sequence, and RPC
--          privileges across `public` schema tables after strict RLS/REVOKE rules
--          (fixes PostgreSQL 42501 permission denied for service_role API calls).
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant all privileges on all functions in schema public to service_role;

alter default privileges in schema public
  grant all privileges on tables to service_role;

alter default privileges in schema public
  grant all privileges on sequences to service_role;

alter default privileges in schema public
  grant all privileges on functions to service_role;
