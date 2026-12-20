-- ============================================================================
-- FILE: backend/supabase/migrations/002_razorpay_catalog_orders.sql
-- PURPOSE: Server-authoritative catalog pricing, promo codes, Razorpay order
--          tracking, line items, webhook idempotency log, and license metadata.
--          Client-submitted prices are NEVER trusted; backend reads this table.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Authoritative Digital Catalog Pricing (Products & Bundles)
-- ----------------------------------------------------------------------------
create table if not exists public.catalog_items (
  id text primary key,
  item_type text not null check (item_type in ('product', 'bundle')),
  slug text not null unique,
  title text not null,
  price_usd numeric(10, 2) not null check (price_usd >= 0),
  price_inr numeric(10, 2) not null check (price_inr >= 0),
  commercial_multiplier numeric(5, 2) not null default 1.80 check (commercial_multiplier >= 1),
  studio_multiplier numeric(5, 2) not null default 3.00 check (studio_multiplier >= 1),
  file_count_and_size text not null default 'Verified Release Archive',
  is_free boolean not null default false,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.catalog_items enable row level security;
revoke all on public.catalog_items from anon, authenticated;
grant select on public.catalog_items to anon, authenticated;

create policy "catalog_items_select_active"
  on public.catalog_items
  for select
  to anon, authenticated
  using (is_active = true);

-- Seed authoritative prices matching KromaVault storefront catalog
insert into public.catalog_items (
  id, item_type, slug, title, price_usd, price_inr, commercial_multiplier, studio_multiplier, file_count_and_size, is_free
) values
  ('prod-aether-vrm', 'product', 'aether-cyber-vrm-avatar-studio', 'Aether Cyber VRM Avatar Studio', 39.00, 3299.00, 1.80, 2.80, '48 Files · 1.24 GB', false),
  ('prod-ai-persona-kit', 'product', 'studio-ai-influencer-persona-kit', 'Studio AI Influencer Persona Kit', 29.00, 2499.00, 1.80, 3.00, '120 Sheets · 860 MB', false),
  ('prod-kuro-cyber-rig', 'product', 'kuro-stylized-3d-character-rig', 'Kuro Stylized 3D Character Rig', 34.00, 2899.00, 1.80, 3.00, '32 Files · 690 MB', false),
  ('prod-starter-avatar-free', 'product', 'minimalist-creator-avatar-starter', 'Minimalist Creator Avatar Starter', 0.00, 0.00, 1.00, 3.00, '8 Files · 48 MB', true),
  ('prod-obsidian-icons', 'product', 'obsidian-3d-glass-icon-pack', 'Obsidian 3D Glass Icon Pack', 24.00, 1999.00, 1.80, 3.00, '120 Icons · 640 MB', false),
  ('prod-creator-brand-os', 'product', 'creator-brand-and-thumbnail-os', 'Creator Brand & Thumbnail OS', 19.00, 1599.00, 1.80, 3.00, '60 Templates · 410 MB', false),
  ('prod-noir-grain-overlays', 'product', 'noir-film-grain-and-gradient-overlays', 'Noir Film Grain & Gradient Overlays', 15.00, 1299.00, 1.80, 3.00, '65 Assets · 980 MB', false),
  ('prod-editorial-store-kit', 'product', 'kroma-editorial-storefront-ui-kit', 'Kroma Editorial Storefront UI Kit', 49.00, 4199.00, 1.90, 3.00, '48 Screens · 210 MB', false),
  ('prod-bento-saas-next', 'product', 'bento-saas-dashboard-nextjs-kit', 'Bento SaaS Dashboard Next.js Kit', 59.00, 4999.00, 1.80, 3.00, '36 Blocks · 85 MB', false),
  ('prod-framer-studio-folio', 'product', 'framer-studio-portfolio-system', 'Framer Studio Portfolio System', 35.00, 2999.00, 1.80, 3.00, '14 Pages · 120 MB', false),
  ('prod-prompt-character-engine', 'product', 'consistent-ai-character-prompt-engine', 'Consistent AI Character Prompt Engine', 22.00, 1799.00, 1.80, 3.00, '85 Modules · 35 MB', false),
  ('prod-notion-creator-vault', 'product', 'notion-solopreneur-digital-store-os', 'Notion Solopreneur Digital Store OS', 19.00, 1499.00, 1.70, 3.00, '12 Databases · 18 MB', false),
  ('prod-vespera-vtuber', 'product', 'vespera-cyberpunk-vtuber-avatar', 'Vespera Cyberpunk VTuber Avatar', 44.00, 3699.00, 1.80, 2.80, '56 Files · 1.4 GB', false),
  ('prod-kinetic-motion', 'product', 'kinetic-reels-and-stream-motion-pack', 'Kinetic Reels & Stream Motion Pack', 28.00, 2399.00, 1.80, 3.00, '90 Clips · 1.6 GB', false),
  ('prod-chroma-meshes', 'product', 'chroma-3d-abstract-mesh-wallpapers', 'Chroma 3D Abstract Mesh Wallpapers', 16.00, 1399.00, 1.80, 3.00, '50 Files · 740 MB', false),
  ('prod-ai-saas-landing', 'product', 'linear-style-ai-saas-landing-kit', 'Linear-Style AI SaaS Landing Kit', 45.00, 3799.00, 1.90, 3.00, '24 Sections · 115 MB', false),
  ('prod-automation-vault', 'product', 'n8n-and-make-creator-automation-vault', 'n8n & Make Creator Automation Vault', 32.00, 2699.00, 1.80, 3.00, '18 Flows · 28 MB', false),
  ('bundle-avatar-studio', 'bundle', 'ai-creator-avatar-studio-bundle', 'AI Creator Avatar Studio', 74.00, 6299.00, 1.80, 3.00, '4 packs · 200+ assets', false),
  ('bundle-brand-motion', 'bundle', 'brand-and-motion-pro-bundle', 'Brand & Motion Pro Bundle', 39.00, 3299.00, 1.80, 3.00, '3 packs · 245 assets', false),
  ('bundle-indie-launch', 'bundle', 'full-stack-indie-maker-bundle', 'Indie Maker Launch Vault', 99.00, 8499.00, 1.80, 3.00, '4 packs · 96 screens', false)
on conflict (id) do update set
  slug = excluded.slug,
  title = excluded.title,
  price_usd = excluded.price_usd,
  price_inr = excluded.price_inr,
  commercial_multiplier = excluded.commercial_multiplier,
  studio_multiplier = excluded.studio_multiplier,
  file_count_and_size = excluded.file_count_and_size,
  is_free = excluded.is_free,
  updated_at = now();

-- ----------------------------------------------------------------------------
-- 2. Authoritative Promo Codes (Server-Side Only)
-- ----------------------------------------------------------------------------
create table if not exists public.promo_codes (
  code text primary key,
  percent_off integer not null check (percent_off > 0 and percent_off <= 90),
  label text not null,
  is_active boolean not null default true,
  expires_at timestamptz
);

alter table public.promo_codes enable row level security;
revoke all on public.promo_codes from anon, authenticated;

insert into public.promo_codes (code, percent_off, label, is_active) values
  ('LAUNCH20', 20, '20% Launch Offer', true),
  ('CREATOR10', 10, '10% Creator Discount', true)
on conflict (code) do update set
  percent_off = excluded.percent_off,
  label = excluded.label,
  is_active = excluded.is_active;

-- ----------------------------------------------------------------------------
-- 3. Extend Orders & Licenses for Razorpay Tracking + Line Items
-- ----------------------------------------------------------------------------
alter table public.orders
  add column if not exists buyer_email text not null default '',
  add column if not exists promo_code text,
  add column if not exists subtotal_minor integer not null default 0,
  add column if not exists discount_minor integer not null default 0,
  add column if not exists total_minor integer not null default 0,
  add column if not exists razorpay_order_id text unique,
  add column if not exists razorpay_payment_id text unique,
  add column if not exists paid_at timestamptz;

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  item_id text not null references public.catalog_items (id),
  item_type text not null check (item_type in ('product', 'bundle')),
  slug text not null,
  title text not null,
  license_tier text not null check (license_tier in ('personal', 'commercial', 'studio')),
  file_count_and_size text not null default 'Verified Release Archive',
  unit_amount_minor integer not null check (unit_amount_minor >= 0)
);

alter table public.order_items enable row level security;
revoke all on public.order_items from anon, authenticated;
grant select on public.order_items to authenticated;

create policy "order_items_select_own"
  on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = auth.uid()
    )
  );

alter table public.licenses
  add column if not exists slug text not null default '',
  add column if not exists title text not null default '',
  add column if not exists file_count_and_size text not null default 'Verified Release Archive';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'licenses_order_item_tier_unique'
  ) then
    alter table public.licenses
      add constraint licenses_order_item_tier_unique
      unique (order_id, item_id, license_tier);
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 4. Webhook Idempotency Log (Prevents Replay & Duplicate Fulfillment)
-- ----------------------------------------------------------------------------
create table if not exists public.payment_webhook_events (
  event_id text primary key,
  event_type text not null,
  razorpay_order_id text,
  razorpay_payment_id text,
  processed_at timestamptz not null default now()
);

alter table public.payment_webhook_events enable row level security;
revoke all on public.payment_webhook_events from anon, authenticated;
