-- ============================================================================
-- FILE: backend/supabase/migrations/003_private_storage_downloads.sql
-- PURPOSE: Private non-public archive bucket (`vault-releases`), server-only
--          object key mappings, atomic race-condition-safe download claim RPC
--          (max 5 downloads per paid license), and download audit trail.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Create Strictly Private Storage Bucket (Zero Public URL Access)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'vault-releases',
  'vault-releases',
  false,
  2147483648, -- 2 GB max archive size
  array['application/zip', 'application/x-zip-compressed', 'application/octet-stream']
)
on conflict (id) do update set
  public = false;

-- ----------------------------------------------------------------------------
-- 2. Private Object Key Mapping (Server-Only — Never Exposed to Clients)
-- ----------------------------------------------------------------------------
create table if not exists public.asset_storage_objects (
  item_id text primary key references public.catalog_items (id) on delete cascade,
  storage_bucket text not null default 'vault-releases',
  object_key text not null unique,
  file_name text not null,
  sha256_checksum text,
  updated_at timestamptz not null default now()
);

alter table public.asset_storage_objects enable row level security;
revoke all on public.asset_storage_objects from anon, authenticated;

-- Seed default private archive paths matching every catalog product & bundle
insert into public.asset_storage_objects (item_id, storage_bucket, object_key, file_name)
values
  ('prod-aether-vrm', 'vault-releases', 'releases/products/aether-cyber-vrm-avatar-studio.zip', 'aether-cyber-vrm-avatar-studio-kromavault.zip'),
  ('prod-ai-persona-kit', 'vault-releases', 'releases/products/studio-ai-influencer-persona-kit.zip', 'studio-ai-influencer-persona-kit-kromavault.zip'),
  ('prod-kuro-cyber-rig', 'vault-releases', 'releases/products/kuro-stylized-3d-character-rig.zip', 'kuro-stylized-3d-character-rig-kromavault.zip'),
  ('prod-starter-avatar-free', 'vault-releases', 'releases/products/minimalist-creator-avatar-starter.zip', 'minimalist-creator-avatar-starter-kromavault.zip'),
  ('prod-obsidian-icons', 'vault-releases', 'releases/products/obsidian-3d-glass-icon-pack.zip', 'obsidian-3d-glass-icon-pack-kromavault.zip'),
  ('prod-creator-brand-os', 'vault-releases', 'releases/products/creator-brand-and-thumbnail-os.zip', 'creator-brand-and-thumbnail-os-kromavault.zip'),
  ('prod-noir-grain-overlays', 'vault-releases', 'releases/products/noir-film-grain-and-gradient-overlays.zip', 'noir-film-grain-and-gradient-overlays-kromavault.zip'),
  ('prod-editorial-store-kit', 'vault-releases', 'releases/products/kroma-editorial-storefront-ui-kit.zip', 'kroma-editorial-storefront-ui-kit-kromavault.zip'),
  ('prod-bento-saas-next', 'vault-releases', 'releases/products/bento-saas-dashboard-nextjs-kit.zip', 'bento-saas-dashboard-nextjs-kit-kromavault.zip'),
  ('prod-framer-studio-folio', 'vault-releases', 'releases/products/framer-studio-portfolio-system.zip', 'framer-studio-portfolio-system-kromavault.zip'),
  ('prod-prompt-character-engine', 'vault-releases', 'releases/products/consistent-ai-character-prompt-engine.zip', 'consistent-ai-character-prompt-engine-kromavault.zip'),
  ('prod-notion-creator-vault', 'vault-releases', 'releases/products/notion-solopreneur-digital-store-os.zip', 'notion-solopreneur-digital-store-os-kromavault.zip'),
  ('prod-vespera-vtuber', 'vault-releases', 'releases/products/vespera-cyberpunk-vtuber-avatar.zip', 'vespera-cyberpunk-vtuber-avatar-kromavault.zip'),
  ('prod-kinetic-motion', 'vault-releases', 'releases/products/kinetic-reels-and-stream-motion-pack.zip', 'kinetic-reels-and-stream-motion-pack-kromavault.zip'),
  ('prod-chroma-meshes', 'vault-releases', 'releases/products/chroma-3d-abstract-mesh-wallpapers.zip', 'chroma-3d-abstract-mesh-wallpapers-kromavault.zip'),
  ('prod-ai-saas-landing', 'vault-releases', 'releases/products/linear-style-ai-saas-landing-kit.zip', 'linear-style-ai-saas-landing-kit-kromavault.zip'),
  ('prod-automation-vault', 'vault-releases', 'releases/products/n8n-and-make-creator-automation-vault.zip', 'n8n-and-make-creator-automation-vault-kromavault.zip'),
  ('bundle-avatar-studio', 'vault-releases', 'releases/bundles/ai-creator-avatar-studio-bundle.zip', 'ai-creator-avatar-studio-bundle-kromavault.zip'),
  ('bundle-brand-motion', 'vault-releases', 'releases/bundles/brand-and-motion-pro-bundle.zip', 'brand-and-motion-pro-bundle-kromavault.zip'),
  ('bundle-indie-launch', 'vault-releases', 'releases/bundles/full-stack-indie-maker-bundle.zip', 'full-stack-indie-maker-bundle-kromavault.zip')
on conflict (item_id) do update set
  storage_bucket = excluded.storage_bucket,
  object_key = excluded.object_key,
  file_name = excluded.file_name,
  updated_at = now();

-- ----------------------------------------------------------------------------
-- 3. Atomic Download Quota Claim RPC (Blocks Race-Condition Over-Downloads)
-- ----------------------------------------------------------------------------
create or replace function public.claim_license_download(
  p_user_id uuid,
  p_license_key text
)
returns table (
  license_id uuid,
  item_id text,
  slug text,
  downloads_used integer,
  max_downloads integer
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  update public.licenses l
  set downloads_used = l.downloads_used + 1
  from public.orders o
  where l.order_id = o.id
    and l.user_id = p_user_id
    and l.license_key = p_license_key
    and l.revoked_at is null
    and o.status = 'paid'
    and l.downloads_used < l.max_downloads
  returning l.id, l.item_id, l.slug, l.downloads_used, l.max_downloads;
end;
$$;

revoke all on function public.claim_license_download(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_license_download(uuid, text) to service_role;

-- ----------------------------------------------------------------------------
-- 4. Download Audit Trail (Service Role Only)
-- ----------------------------------------------------------------------------
create table if not exists public.download_audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  license_id uuid not null references public.licenses (id) on delete cascade,
  item_id text not null,
  storage_provider text not null,
  ip_hash text,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.download_audit_logs enable row level security;
revoke all on public.download_audit_logs from anon, authenticated;
