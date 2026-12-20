-- ============================================================================
-- FILE: backend/supabase/migrations/004_catalog_details_and_newsletter.sql
-- PURPOSE: Extends `public.catalog_items` to store complete Product & Bundle
--          metadata in PostgreSQL and creates privacy-locked
--          `public.newsletter_subscribers` (service_role read/write only).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Extend Catalog Items for Complete DB-Driven Storefront Rendering
-- ----------------------------------------------------------------------------
alter table public.catalog_items
  add column if not exists category text check (category in ('digital-avatars', 'graphics-kits', 'ui-templates', 'ai-systems')),
  add column if not exists badge text not null default '',
  add column if not exists tagline text not null default '',
  add column if not exists is_featured boolean not null default false,
  add column if not exists is_bestseller boolean not null default false,
  add column if not exists creator jsonb not null default '{}'::jsonb,
  add column if not exists compare_at_usd numeric(10, 2),
  add column if not exists compare_at_inr numeric(10, 2),
  add column if not exists specs jsonb not null default '{}'::jsonb,
  add column if not exists stats jsonb not null default '{}'::jsonb,
  add column if not exists preview_media jsonb not null default '{}'::jsonb,
  add column if not exists summary_30_sec jsonb not null default '[]'::jsonb,
  add column if not exists whats_included jsonb not null default '[]'::jsonb,
  add column if not exists file_tree jsonb not null default '[]'::jsonb,
  add column if not exists editorial_guide jsonb not null default '{}'::jsonb,
  add column if not exists sections jsonb not null default '[]'::jsonb,
  add column if not exists bundle_meta jsonb not null default '{}'::jsonb,
  add column if not exists sort_order integer not null default 100;

create index if not exists catalog_items_active_sort_idx
  on public.catalog_items (is_active, item_type, sort_order);

-- ----------------------------------------------------------------------------
-- 2. Newsletter Subscribers (Strict Privacy Lock: Zero Client Read Access)
-- ----------------------------------------------------------------------------
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique,
  status text not null default 'subscribed' check (status in ('subscribed', 'unsubscribed')),
  unsubscribe_token text not null unique,
  source text not null default 'homepage',
  ip_hash text,
  subscribed_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);

alter table public.newsletter_subscribers enable row level security;
revoke all on public.newsletter_subscribers from anon, authenticated;
