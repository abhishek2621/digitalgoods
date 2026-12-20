/**
 * ============================================================================
 * FILE: admin-portal/src/app/settings/page.tsx
 * PURPOSE: Shopify Polaris Store Settings & Infrastructure Health — verifies
 *          Supabase Auth/DB, Razorpay checkout/webhooks, private `.zip` bucket,
 *          Resend receipts, Turnstile/Redis security, and active admin operators.
 * ============================================================================
 */
"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  CircleAlert,
  Database,
  Globe,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAdminAuth } from "@/context/AdminAuthContext";
import {
  fetchAdminSettings,
  type AdminSettingsResponse,
} from "@/services/adminService";

export default function AdminSettingsPage() {
  const { isAdmin } = useAdminAuth();
  const [data, setData] = useState<AdminSettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    fetchAdminSettings()
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const integrations = data?.integrations;
  const healthChecks = integrations
    ? [
        {
          name: "Supabase Auth & PostgreSQL",
          ok: integrations.supabase,
          detail: integrations.supabase
            ? "Connected with RLS & strict admin role checks"
            : "Add SUPABASE_URL, ANON_KEY & SERVICE_ROLE_KEY in backend/.env",
        },
        {
          name: "Razorpay Payments & Webhooks",
          ok: integrations.razorpay,
          detail: integrations.razorpay
            ? "Checkout signature & server webhook verification active"
            : "Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET & RAZORPAY_WEBHOOK_SECRET",
        },
        {
          name: `Private Asset Storage (${integrations.storageProvider.toUpperCase()})`,
          ok: integrations.storageConfigured,
          detail: `Private bucket "${integrations.privateBucket}" for 5-min signed zip URLs`,
        },
        {
          name: "Transactional Receipt Emails (Resend)",
          ok: integrations.resendReceipts,
          detail: `Sender: ${integrations.receiptFromEmail}`,
        },
        {
          name: "Cloudflare Turnstile Bot Gate",
          ok: integrations.turnstile,
          detail: integrations.turnstile
            ? "Turnstile challenge enforced on public auth & newsletter routes"
            : "Optional in dev; set TURNSTILE_SECRET_KEY before production launch",
        },
        {
          name: "Upstash Redis Rate Limiting",
          ok: integrations.redisRateLimit,
          detail: integrations.redisRateLimit
            ? "Distributed IP & OTP rate limiting connected"
            : "Using in-memory fallback rate limiter for single-node dev",
        },
      ]
    : [];

  return (
    <AdminShell
      title="Settings"
      subtitle="Infrastructure health checks, storefront/admin origins, and verified operator access."
    >
      {loading || !data ? (
        <div className="admin-card rounded-xl p-10 text-center text-xs text-text-muted">
          Loading store configuration...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Integrations Health */}
          <section className="lg:col-span-7 admin-card rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold inline-flex items-center gap-2">
                <Database className="h-4 w-4 text-accent-warm" />
                <span>Payments, Storage &amp; Security Health</span>
              </h2>
              <span className="font-mono text-[11px] rounded-md bg-surface-elevated border border-[var(--border-subtle)] px-2 py-0.5 uppercase">
                {data.integrations.nodeEnv}
              </span>
            </div>

            <div className="space-y-2.5">
              {healthChecks.map((item) => (
                <div
                  key={item.name}
                  className="rounded-lg border border-[var(--border-subtle)] bg-surface-elevated/60 p-3 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-text-primary">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-text-secondary mt-0.5">
                      {item.detail}
                    </p>
                  </div>
                  <span
                    className="shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                    style={{
                      backgroundColor: item.ok
                        ? "var(--polaris-green-bg)"
                        : "var(--polaris-amber-bg)",
                      color: item.ok
                        ? "var(--polaris-green-text)"
                        : "var(--polaris-amber-text)",
                    }}
                  >
                    {item.ok ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <CircleAlert className="h-3 w-3" />
                    )}
                    <span>{item.ok ? "Connected" : "Needs Setup"}</span>
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Origins & Verified Admins */}
          <div className="lg:col-span-5 space-y-5">
            <section className="admin-card rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold inline-flex items-center gap-2">
                <Globe className="h-4 w-4 text-accent-warm" />
                <span>Origin Isolation</span>
              </h2>
              <div className="space-y-2 text-xs">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-surface-elevated px-3 py-2 flex items-center justify-between">
                  <span className="text-text-secondary">Storefront Origin</span>
                  <span className="font-mono text-text-primary">
                    {data.integrations.storefrontOrigin}
                  </span>
                </div>
                <div className="rounded-lg border border-[var(--border-subtle)] bg-surface-elevated px-3 py-2 flex items-center justify-between">
                  <span className="text-text-secondary">Admin Portal Origin</span>
                  <span className="font-mono text-text-primary">
                    {data.integrations.adminOrigin}
                  </span>
                </div>
              </div>
            </section>

            <section className="admin-card rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold inline-flex items-center gap-2">
                  <Users className="h-4 w-4 text-accent-warm" />
                  <span>Verified Admin Operators</span>
                </h2>
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              </div>

              {data.admins.length === 0 ? (
                <p className="text-xs text-text-muted py-4">
                  {data.dbConfigured
                    ? "No profiles with role = 'admin' found yet. Promote your Supabase user row to role = 'admin'."
                    : "Admin list loads automatically once Supabase database keys are configured."}
                </p>
              ) : (
                <div className="space-y-2">
                  {data.admins.map((adm) => (
                    <div
                      key={adm.id}
                      className="rounded-lg border border-[var(--border-subtle)] bg-surface-elevated px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-text-primary truncate">
                          {adm.full_name || "Admin Operator"}
                        </p>
                        <p className="text-[11px] font-mono text-text-muted truncate">
                          {adm.email ?? adm.phone_e164 ?? adm.id}
                        </p>
                      </div>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium capitalize"
                        style={{
                          backgroundColor: "var(--polaris-green-bg)",
                          color: "var(--polaris-green-text)",
                        }}
                      >
                        {adm.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
