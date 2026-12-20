/**
 * ============================================================================
 * FILE: admin-portal/src/services/adminService.ts
 * PURPOSE: Same-origin HTTP client for KromaVault Admin Portal (`/api/auth/*`,
 *          `/api/admin/*`, `/api/catalog/admin/*`, `/api/downloads/admin/*`).
 * ============================================================================
 */
"use client";

export interface AdminUser {
  id: string;
  role: "buyer" | "admin";
  fullName: string;
  email: string | null;
  phone: string | null;
  providers: string[];
}

export interface SessionInfo {
  user: AdminUser | null;
  authConfigured: boolean;
  backendReachable: boolean;
  tempDevAdminAvailable: boolean;
}

export interface AdminOverviewStats {
  paidOrders: number;
  freebieOrders: number;
  pendingOrders: number;
  revenueByCurrency: Record<string, number>;
  activeLicenses: number;
  revokedLicenses: number;
  totalDownloads: number;
  activeSubscribers: number;
  catalogItemsCount: number;
}

export interface AdminDailySeriesPoint {
  date: string;
  orders: number;
  revenueUsd: number;
  revenueInr: number;
}

export interface AdminTopItem {
  itemId: string;
  title: string;
  orders: number;
  revenueUsd: number;
  revenueInr: number;
}

export interface AdminIntegrationSummary {
  supabase: boolean;
  razorpay: boolean;
  storage: boolean;
  storageProvider: string;
  receipts: boolean;
  redis: boolean;
  turnstile: boolean;
}

export interface AdminCatalogItem {
  id: string;
  item_type: "product" | "bundle";
  slug: string;
  title: string;
  category: string | null;
  badge: string;
  tagline: string;
  price_usd: number | string;
  price_inr: number | string;
  commercial_multiplier: number | string;
  compare_at_usd?: number | string | null;
  compare_at_inr?: number | string | null;
  file_count_and_size: string;
  is_free: boolean;
  is_featured: boolean;
  is_bestseller: boolean;
  is_active: boolean;
  preview_media?: { thumbnailUrl?: string; galleryUrls?: string[] } | null;
  specs?: Record<string, unknown> | null;
  summary_30_sec?: string[] | null;
  whats_included?: string[] | null;
  bundle_meta?: { includedItemIds?: string[]; [key: string]: unknown } | null;
  updated_at?: string;
  archive?: {
    item_id: string;
    object_key: string;
    file_name: string;
    updated_at: string;
  } | null;
}

export interface AdminCustomerRow {
  id: string;
  role: "buyer" | "admin";
  full_name: string;
  email: string | null;
  phone_e164: string | null;
  status: "active" | "suspended";
  created_at: string;
  updated_at: string;
  ordersCount: number;
  spendByCurrency: Record<string, number>;
  activeLicensesCount: number;
}

export interface AdminSettingsResponse {
  dbConfigured: boolean;
  integrations: {
    supabase: boolean;
    razorpay: boolean;
    storageProvider: string;
    privateBucket: string;
    storageConfigured: boolean;
    resendReceipts: boolean;
    receiptFromEmail: string;
    turnstile: boolean;
    redisRateLimit: boolean;
    storefrontOrigin: string;
    adminOrigin: string;
    nodeEnv: string;
  };
  admins: {
    id: string;
    full_name: string;
    email: string | null;
    phone_e164: string | null;
    status: string;
    created_at: string;
  }[];
}

export interface AdminOrderRow {
  id: string;
  order_code: string;
  buyer_email: string;
  currency: string;
  total_amount: number | string;
  promo_code: string | null;
  payment_gateway: string;
  razorpay_payment_id: string | null;
  status: string;
  receipt_sent_at: string | null;
  created_at: string;
  order_items?: { item_id: string; title: string; license_tier: string }[];
}

export interface AdminLicenseRow {
  id: string;
  item_id: string;
  item_type: "product" | "bundle";
  slug: string;
  title: string;
  license_tier: "personal" | "commercial";
  license_key: string;
  downloads_used: number;
  max_downloads: number;
  revoked_at: string | null;
  created_at: string;
  orders?: {
    order_code?: string;
    buyer_email?: string;
    status?: string;
  } | null;
}

export interface AdminPromoRow {
  code: string;
  percent_off: number;
  label: string;
  is_active: boolean;
  expires_at: string | null;
  scope: "all" | "selected";
  applicable_item_ids: string[];
}

export interface AdminSubscriberRow {
  id: string;
  email: string;
  status: "subscribed" | "active" | "unsubscribed";
  source: string;
  subscribed_at: string;
  unsubscribed_at: string | null;
}

export interface AdminAuditRow {
  id: string;
  event_type: string;
  user_id: string | null;
  success: boolean;
  reason: string | null;
  created_at: string;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    credentials: "include",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchAdminSession(): Promise<SessionInfo> {
  try {
    const res = await fetch("/api/auth/me", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) {
      return {
        user: null,
        authConfigured: false,
        backendReachable: false,
        tempDevAdminAvailable: false,
      };
    }
    const data = (await res.json()) as {
      user: AdminUser | null;
      authConfigured?: boolean;
      tempDevAdminAvailable?: boolean;
    };
    return {
      user: data.user,
      authConfigured: Boolean(data.authConfigured),
      backendReachable: true,
      tempDevAdminAvailable: Boolean(data.tempDevAdminAvailable),
    };
  } catch {
    return {
      user: null,
      authConfigured: false,
      backendReachable: false,
      tempDevAdminAvailable: false,
    };
  }
}

// [TEMP-ADMIN-LOGIN]: Removable dev-only login when Supabase keys are unconfigured
export async function loginTemporaryDevAdmin(input?: {
  fullName?: string;
  email?: string;
}) {
  return apiJson<{ ok: boolean; user: AdminUser }>("/api/auth/dev-admin-login", {
    method: "POST",
    body: JSON.stringify(input ?? {}),
  });
}

export async function sendAdminEmailMagicLink(email: string) {
  return apiJson<{ ok: boolean; expiresInMinutes?: number }>(
    "/api/auth/email/magic-link",
    {
      method: "POST",
      body: JSON.stringify({ email, portal: "admin" }),
    }
  );
}

export async function verifyAdminEmailMagicLink(payload: {
  tokenHash?: string;
  accessToken?: string;
  refreshToken?: string;
  txId?: string;
  type: "magiclink" | "email" | "signup";
}) {
  return apiJson<{
    ok?: boolean;
    user?: AdminUser;
    approvedOnDevice?: boolean;
    sameDevice?: boolean;
    message?: string;
  }>("/api/auth/email/verify", {
    method: "POST",
    body: JSON.stringify({ ...payload, portal: "admin" }),
  });
}

export async function pollAdminEmailApproval(): Promise<{
  status: "pending" | "approved" | "expired";
  user?: AdminUser;
}> {
  try {
    const res = await fetch("/api/auth/email/poll", {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) {
      return { status: "pending" };
    }
    return (await res.json()) as {
      status: "pending" | "approved" | "expired";
      user?: AdminUser;
    };
  } catch {
    return { status: "pending" };
  }
}

export async function sendAdminPhoneOtp(countryCode: string, phone: string) {
  return apiJson<{ ok: boolean; challengeId: string; cooldownSeconds: number }>(
    "/api/auth/phone/send-otp",
    {
      method: "POST",
      body: JSON.stringify({ countryCode, phone, portal: "admin" }),
    }
  );
}

export async function verifyAdminPhoneOtp(payload: {
  challengeId: string;
  countryCode: string;
  phone: string;
  otp: string;
}) {
  return apiJson<{ ok: boolean; user: AdminUser }>("/api/auth/phone/verify-otp", {
    method: "POST",
    body: JSON.stringify({ ...payload, portal: "admin" }),
  });
}

export async function logoutAdminSession() {
  await apiJson("/api/auth/logout", { method: "POST", body: "{}" });
}

export async function fetchAdminOverview(
  range: "7d" | "30d" | "90d" | "all" = "30d"
) {
  return apiJson<{
    dbConfigured: boolean;
    range: string;
    integrations: AdminIntegrationSummary;
    stats: AdminOverviewStats;
    dailySeries: AdminDailySeriesPoint[];
    topItems: AdminTopItem[];
    recentOrders: AdminOrderRow[];
    recentAuditLogs: AdminAuditRow[];
  }>(`/api/admin/overview?range=${encodeURIComponent(range)}`);
}

export async function fetchAdminCatalog() {
  return apiJson<{ dbConfigured: boolean; items: AdminCatalogItem[] }>(
    "/api/admin/catalog"
  );
}

export async function upsertAdminCatalogItem(payload: {
  id: string;
  itemType: "product" | "bundle";
  slug: string;
  title: string;
  category:
    | "digital-avatars"
    | "graphics-kits"
    | "ui-templates"
    | "ai-systems"
    | null;
  badge: string;
  tagline: string;
  priceUsd: number;
  priceInr: number;
  commercialMultiplier: number;
  fileCountAndSize: string;
  isFree: boolean;
  isFeatured: boolean;
  isBestseller: boolean;
  isActive: boolean;
  previewMedia?: { thumbnailUrl: string; galleryUrls: string[] };
  summary30Sec?: string[];
  whatsIncluded?: string[];
  bundleMeta?: Record<string, unknown>;
  specs?: Record<string, unknown>;
}) {
  return apiJson<{ ok: boolean; id: string }>("/api/catalog/admin/upsert", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function toggleAdminCatalogStatus(id: string, isActive: boolean) {
  return apiJson<{ ok: boolean }>(
    `/api/admin/catalog/${encodeURIComponent(id)}/active`,
    {
      method: "POST",
      body: JSON.stringify({ isActive }),
    }
  );
}

export async function bulkToggleAdminCatalogStatus(
  ids: string[],
  isActive: boolean
) {
  return apiJson<{ ok: boolean; updatedCount: number; isActive: boolean }>(
    "/api/admin/catalog/bulk-active",
    {
      method: "POST",
      body: JSON.stringify({ ids, isActive }),
    }
  );
}

export async function uploadPrivateArchiveFile(
  itemId: string,
  file: File
): Promise<{ objectKey: string; bucket: string }> {
  const signed = await apiJson<{
    uploadUrl: string;
    objectKey: string;
    bucket: string;
  }>("/api/downloads/admin/upload-url", {
    method: "POST",
    body: JSON.stringify({ itemId, fileName: file.name }),
  });

  const uploadRes = await fetch(signed.uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": file.type || "application/zip",
    },
    body: file,
  });

  if (!uploadRes.ok) {
    throw new Error(
      `Storage bucket rejected file upload (${uploadRes.status}). Check bucket CORS & credentials.`
    );
  }

  return { objectKey: signed.objectKey, bucket: signed.bucket };
}

export async function fetchAdminOrders(q = "", status = "all") {
  const params = new URLSearchParams({ q, status });
  return apiJson<{ dbConfigured: boolean; orders: AdminOrderRow[] }>(
    `/api/admin/orders?${params.toString()}`
  );
}

export async function fetchAdminOrderDetail(id: string) {
  return apiJson<{
    order: Omit<AdminOrderRow, "order_items"> & {
      razorpay_order_id?: string | null;
      subtotal_minor?: number;
      discount_minor?: number;
      total_minor?: number;
      paid_at?: string | null;
      order_items?: {
        id: string;
        item_id: string;
        item_type: string;
        slug: string;
        title: string;
        license_tier: string;
        file_count_and_size: string;
        unit_amount_minor: number;
      }[];
    };
    licenses: AdminLicenseRow[];
  }>(`/api/admin/orders/${encodeURIComponent(id)}`);
}

export async function resendAdminOrderReceipt(id: string) {
  return apiJson<{ ok: boolean; receiptSentAt: string }>(
    `/api/admin/orders/${encodeURIComponent(id)}/resend-receipt`,
    { method: "POST", body: "{}" }
  );
}

export async function fetchAdminLicenses(q = "") {
  const params = new URLSearchParams({ q });
  return apiJson<{ dbConfigured: boolean; licenses: AdminLicenseRow[] }>(
    `/api/admin/licenses?${params.toString()}`
  );
}

export async function setAdminLicenseRevoked(id: string, revoked: boolean) {
  return apiJson<{ ok: boolean; revokedAt: string | null }>(
    `/api/admin/licenses/${encodeURIComponent(id)}/revoke`,
    {
      method: "POST",
      body: JSON.stringify({ revoked }),
    }
  );
}

export async function resetAdminLicenseDownloads(id: string) {
  return apiJson<{ ok: boolean; id: string; downloadsUsed: number }>(
    `/api/admin/licenses/${encodeURIComponent(id)}/reset-downloads`,
    { method: "POST", body: "{}" }
  );
}

export async function fetchAdminPromos() {
  return apiJson<{ dbConfigured: boolean; promos: AdminPromoRow[] }>(
    "/api/admin/promos"
  );
}

export async function upsertAdminPromo(payload: {
  code: string;
  percentOff: number;
  label: string;
  isActive: boolean;
  expiresAt?: string | null;
  scope: "all" | "selected";
  applicableItemIds: string[];
}) {
  return apiJson<{ ok: boolean; code: string }>("/api/admin/promos/upsert", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminPromo(code: string) {
  return apiJson<{ ok: boolean }>(
    `/api/admin/promos/${encodeURIComponent(code)}`,
    { method: "DELETE" }
  );
}

export async function fetchAdminSubscribers() {
  return apiJson<{ dbConfigured: boolean; subscribers: AdminSubscriberRow[] }>(
    "/api/admin/subscribers"
  );
}

export async function fetchAdminAuditLogs() {
  return apiJson<{ dbConfigured: boolean; logs: AdminAuditRow[] }>(
    "/api/admin/audit-logs"
  );
}

export async function fetchAdminCustomers(q = "", status = "all") {
  const params = new URLSearchParams({ q, status });
  return apiJson<{ dbConfigured: boolean; customers: AdminCustomerRow[] }>(
    `/api/admin/customers?${params.toString()}`
  );
}

export async function setAdminCustomerStatus(
  id: string,
  status: "active" | "suspended"
) {
  return apiJson<{ ok: boolean; id: string; status: "active" | "suspended" }>(
    `/api/admin/customers/${encodeURIComponent(id)}/status`,
    {
      method: "POST",
      body: JSON.stringify({ status }),
    }
  );
}

export async function fetchAdminSettings() {
  return apiJson<AdminSettingsResponse>("/api/admin/settings");
}
