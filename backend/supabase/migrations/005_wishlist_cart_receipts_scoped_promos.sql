-- ============================================================================
-- FILE: backend/supabase/migrations/005_wishlist_cart_receipts_scoped_promos.sql
-- PURPOSE: Adds persistent synced user cart table (`user_cart_items`),
--          product-scoped promo codes (`scope`, `applicable_item_ids`), and
--          idempotent automatic order receipt tracking (`receipt_sent_at`).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Synced User Shopping Cart Table (Owner Read/Write Only via RLS)
-- ----------------------------------------------------------------------------
create table if not exists public.user_cart_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null,
  item_type text not null check (item_type in ('product', 'bundle')),
  slug text not null,
  title text not null,
  thumbnail_url text not null default '',
  license_tier text not null check (license_tier in ('personal', 'commercial')),
  unit_price_usd numeric(10, 2) not null default 0,
  unit_price_inr numeric(10, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.user_cart_items enable row level security;
revoke all on public.user_cart_items from anon;
grant select, insert, update, delete on public.user_cart_items to authenticated;

drop policy if exists "cart_items_owner_all" on public.user_cart_items;
create policy "cart_items_owner_all"
  on public.user_cart_items
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Ensure authenticated buyers also hold table grants for user_wishlists created in 001
revoke all on public.user_wishlists from anon;
grant select, insert, delete on public.user_wishlists to authenticated;

-- ----------------------------------------------------------------------------
-- 2. Product-Scoped Promo Codes (`scope = 'all' | 'selected'`)
-- ----------------------------------------------------------------------------
alter table public.promo_codes
  add column if not exists scope text not null default 'all' check (scope in ('all', 'selected')),
  add column if not exists applicable_item_ids text[] not null default '{}';

-- Example product-specific promo code restricted strictly to selected avatar items
insert into public.promo_codes (code, percent_off, label, is_active, scope, applicable_item_ids) values
  (
    'AVATAR25',
    25,
    '25% Off Selected Avatar Kits',
    true,
    'selected',
    array[
      'prod-aether-vrm',
      'prod-ai-persona-kit',
      'prod-kuro-cyber-rig',
      'prod-vespera-vtuber'
    ]
  )
on conflict (code) do update set
  percent_off = excluded.percent_off,
  label = excluded.label,
  is_active = excluded.is_active,
  scope = excluded.scope,
  applicable_item_ids = excluded.applicable_item_ids;

-- ----------------------------------------------------------------------------
-- 3. Automatic Order Receipt Delivery Tracking (Idempotent)
-- ----------------------------------------------------------------------------
alter table public.orders
  add column if not exists receipt_sent_at timestamptz;
