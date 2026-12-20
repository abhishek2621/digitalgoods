-- ============================================================================
-- FILE: backend/supabase/migrations/001_auth_rls.sql
-- PURPOSE: PostgreSQL schema, auto-profile trigger, and strict Row-Level
--          Security (RLS) policies for KromaVault buyer accounts, audit logs,
--          carts, wishlists, orders, and commercial licenses.
-- ============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- ----------------------------------------------------------------------------
-- 1. User Profiles (Strict Role Isolation: Buyers CANNOT elevate to admin)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'buyer' check (role in ('buyer', 'admin')),
  full_name text not null default '',
  email citext,
  phone_e164 text,
  avatar_url text,
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_email_unique_idx
  on public.profiles (email)
  where email is not null;

create unique index if not exists profiles_phone_unique_idx
  on public.profiles (phone_e164)
  where phone_e164 is not null;

alter table public.profiles enable row level security;

-- Revoke direct update on privileged columns so authenticated buyers cannot escalate roles
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, avatar_url, updated_at) on public.profiles to authenticated;

create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

create policy "profiles_update_own_safe_columns"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id and role = 'buyer');

-- Auto-create buyer profile whenever a new user signs up via Google, Phone OTP, or Email
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, email, phone_e164, avatar_url)
  values (
    new.id,
    'buyer',
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      ''
    ),
    new.email,
    new.phone,
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update
    set
      email = coalesce(excluded.email, public.profiles.email),
      phone_e164 = coalesce(excluded.phone_e164, public.profiles.phone_e164),
      avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
      updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- ----------------------------------------------------------------------------
-- 2. Immutable Auth Audit Logs (Service Role Only — Zero Client Access)
-- ----------------------------------------------------------------------------
create table if not exists public.auth_audit_logs (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  user_id uuid references auth.users (id) on delete set null,
  target_masked text,
  ip_hash text,
  success boolean not null,
  reason text,
  created_at timestamptz not null default now()
);

alter table public.auth_audit_logs enable row level security;
revoke all on public.auth_audit_logs from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Synced User Wishlists & Carts (Owner Read/Write Only)
-- ----------------------------------------------------------------------------
create table if not exists public.user_wishlists (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.user_wishlists enable row level security;

create policy "wishlists_owner_all"
  on public.user_wishlists
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4. Orders & Commercial Licenses (Read-Only for Buyers; Writes Server/Webhook Only)
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  currency text not null,
  total_amount numeric(12, 2) not null,
  payment_gateway text not null default 'razorpay',
  gateway_payment_id text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'refunded', 'failed')),
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
grant select on public.orders to authenticated;

create policy "orders_select_own"
  on public.orders
  for select
  to authenticated
  using (auth.uid() = user_id);

create table if not exists public.licenses (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null,
  item_type text not null check (item_type in ('product', 'bundle')),
  license_tier text not null check (license_tier in ('personal', 'commercial', 'studio')),
  license_key text not null unique,
  downloads_used integer not null default 0,
  max_downloads integer not null default 5,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.licenses enable row level security;
revoke all on public.licenses from anon, authenticated;
grant select on public.licenses to authenticated;

create policy "licenses_select_own"
  on public.licenses
  for select
  to authenticated
  using (auth.uid() = user_id);
