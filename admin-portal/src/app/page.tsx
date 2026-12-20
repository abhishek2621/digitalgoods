/**
 * ============================================================================
 * FILE: admin-portal/src/app/page.tsx
 * PURPOSE: Shopify Polaris-inspired Home Dashboard displaying date-filtered KPI
 *          metrics, SVG sales & order velocity chart, Store Readiness checklist,
 *          top products, recent orders, and audit telemetry.
 * ============================================================================
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  KeyRound,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  Tag,
  TrendingUp,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAdminAuth } from "@/context/AdminAuthContext";
import {
  fetchAdminOverview,
  type AdminAuditRow,
  type AdminDailySeriesPoint,
  type AdminIntegrationSummary,
  type AdminOrderRow,
  type AdminOverviewStats,
  type AdminTopItem,
} from "@/services/adminService";

const EMPTY_STATS: AdminOverviewStats = {
  paidOrders: 0,
  freebieOrders: 0,
  pendingOrders: 0,
  revenueByCurrency: {},
  activeLicenses: 0,
  revokedLicenses: 0,
  totalDownloads: 0,
  activeSubscribers: 0,
  catalogItemsCount: 0,
};

const EMPTY_INTEGRATIONS: AdminIntegrationSummary = {
  supabase: false,
  razorpay: false,
  storage: false,
  storageProvider: "supabase",
  receipts: false,
  redis: false,
  turnstile: false,
};

const RANGE_OPTIONS: { value: "7d" | "30d" | "90d" | "all"; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "all", label: "All time" },
];

export default function AdminOverviewPage() {
  const { isAdmin } = useAdminAuth();
  const [range, setRange] = useState<"7d" | "30d" | "90d" | "all">("30d");
  const [stats, setStats] = useState<AdminOverviewStats>(EMPTY_STATS);
  const [integrations, setIntegrations] =
    useState<AdminIntegrationSummary>(EMPTY_INTEGRATIONS);
  const [dailySeries, setDailySeries] = useState<AdminDailySeriesPoint[]>([]);
  const [topItems, setTopItems] = useState<AdminTopItem[]>([]);
  const [recentOrders, setRecentOrders] = useState<AdminOrderRow[]>([]);
  const [recentAudits, setRecentAudits] = useState<AdminAuditRow[]>([]);
  const [dbConfigured, setDbConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(
    async (selectedRange = range) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchAdminOverview(selectedRange);
        setDbConfigured(data.dbConfigured);
        setStats(data.stats);
        setIntegrations(data.integrations ?? EMPTY_INTEGRATIONS);
        setDailySeries(data.dailySeries ?? []);
        setTopItems(data.topItems ?? []);
        setRecentOrders(data.recentOrders);
        setRecentAudits(data.recentAuditLogs);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load overview."
        );
      } finally {
        setLoading(false);
      }
    },
    [range]
  );

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    fetchAdminOverview(range)
      .then((data) => {
        if (!active) return;
        setDbConfigured(data.dbConfigured);
        setStats(data.stats);
        setIntegrations(data.integrations ?? EMPTY_INTEGRATIONS);
        setDailySeries(data.dailySeries ?? []);
        setTopItems(data.topItems ?? []);
        setRecentOrders(data.recentOrders);
        setRecentAudits(data.recentAuditLogs);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load overview."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, range]);

  const revenueSummary =
    Object.entries(stats.revenueByCurrency).length > 0
      ? Object.entries(stats.revenueByCurrency)
          .map(([curr, amt]) => `${curr} ${amt.toLocaleString()}`)
          .join(" · ")
      : "USD 0";

  const maxOrdersInSeries = Math.max(
    1,
    ...dailySeries.map((pt) => pt.orders)
  );

  const checklistItems = [
    {
      label: "Supabase Auth & PostgreSQL",
      ready: integrations.supabase,
      hint: "Configure SUPABASE_URL & keys in backend/.env",
    },
    {
      label: "Razorpay Payments & Webhook",
      ready: integrations.razorpay,
      hint: "Set RAZORPAY_KEY_ID, SECRET & WEBHOOK_SECRET",
    },
    {
      label: `Private Release Storage (${integrations.storageProvider.toUpperCase()})`,
      ready: integrations.storage,
      hint: "Private bucket for signed .zip delivery",
    },
    {
      label: "Automatic Email Receipts (Resend)",
      ready: integrations.receipts,
      hint: "Set RESEND_API_KEY for instant license emails",
    },
    {
      label: "Bot Protection (Turnstile) & Redis",
      ready: integrations.turnstile && integrations.redis,
      hint: "Recommended before public launch",
    },
  ];
  const readyCount = checklistItems.filter((c) => c.ready).length;

  return (
    <AdminShell
      title="Home"
      subtitle="Live store performance, order velocity, and operational health."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-surface p-0.5">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRange(opt.value)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                  range === opt.value
                    ? "bg-[var(--bg-pill-active)] text-[var(--text-inverse)]"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => loadOverview(range)}
            disabled={loading}
            className="polaris-btn-secondary inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>

          <Link
            href="/catalog/edit?id=new"
            className="polaris-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add product</span>
          </Link>
        </div>
      }
    >
      {!dbConfigured && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3">
          <span>
            Supabase database keys are not configured in{" "}
            <code className="font-mono font-semibold">backend/.env</code> yet —
            displaying local preview mode.
          </span>
          <Link
            href="/settings"
            className="shrink-0 font-semibold underline underline-offset-2"
          >
            Check Setup Health
          </Link>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Polaris Top KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="admin-card rounded-xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-xs font-medium">Total sales</span>
            <TrendingUp className="h-4 w-4 text-accent-warm" />
          </div>
          <p className="text-xl font-semibold text-text-primary truncate">
            {revenueSummary}
          </p>
          <p className="text-[11px] text-text-muted">
            {stats.paidOrders} fulfilled · {stats.pendingOrders} pending
          </p>
        </div>

        <div className="admin-card rounded-xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-xs font-medium">Orders breakdown</span>
            <ShoppingBag className="h-4 w-4 text-text-muted" />
          </div>
          <p className="text-xl font-semibold text-text-primary">
            {stats.paidOrders} Fulfilled
          </p>
          <p className="text-[11px] text-text-muted">
            {stats.freebieOrders} free unlocks ·{" "}
            {Math.max(0, stats.paidOrders - stats.freebieOrders)} paid checkouts
          </p>
        </div>

        <div className="admin-card rounded-xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-xs font-medium">Licenses &amp; zips</span>
            <KeyRound className="h-4 w-4 text-accent-warm" />
          </div>
          <p className="text-xl font-semibold text-text-primary">
            {stats.activeLicenses} Active
          </p>
          <p className="text-[11px] text-text-muted">
            {stats.totalDownloads} zip downloads · {stats.revokedLicenses}{" "}
            revoked
          </p>
        </div>

        <div className="admin-card rounded-xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-xs font-medium">Catalog &amp; audience</span>
            <Package className="h-4 w-4 text-text-muted" />
          </div>
          <p className="text-xl font-semibold text-text-primary">
            {stats.catalogItemsCount} SKUs
          </p>
          <p className="text-[11px] text-text-muted">
            {stats.activeSubscribers} active newsletter subscribers
          </p>
        </div>
      </section>

      {/* Main Analytics Chart + Setup Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Order Velocity Chart */}
        <section className="lg:col-span-8 admin-card rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-text-primary">
                Order velocity &amp; fulfillment
              </h2>
              <p className="text-xs text-text-secondary">
                Daily completed checkouts and freebie unlocks
              </p>
            </div>
            <Link
              href="/analytics"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent-warm hover:underline"
            >
              <span>View full analytics</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {dailySeries.length === 0 ? (
            <div className="h-44 rounded-lg border border-dashed border-[var(--border-subtle)] bg-surface-elevated flex flex-col items-center justify-center text-center px-4">
              <p className="text-xs font-medium text-text-secondary">
                No completed orders recorded in this window yet
              </p>
              <p className="text-[11px] text-text-muted mt-1">
                Once buyers complete Razorpay checkouts or freebie unlocks, the
                daily order chart will render here automatically.
              </p>
            </div>
          ) : (
            <div className="h-44 flex items-end gap-1.5 pt-4 border-b border-[var(--border-subtle)] pb-2">
              {dailySeries.map((pt) => {
                const heightPct = Math.max(
                  10,
                  Math.round((pt.orders / maxOrdersInSeries) * 100)
                );
                return (
                  <div
                    key={pt.date}
                    title={`${pt.date}: ${pt.orders} orders`}
                    className="flex-1 flex flex-col items-center gap-1 group min-w-[10px]"
                  >
                    <span className="text-[10px] font-mono text-text-muted opacity-0 group-hover:opacity-100 transition-opacity">
                      {pt.orders}
                    </span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full max-w-[26px] rounded-t-md bg-emerald-600/85 hover:bg-emerald-500 transition-all"
                    />
                    <span className="text-[9px] font-mono text-text-muted truncate max-w-full">
                      {pt.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Top Products Strip */}
          <div className="space-y-2 pt-1">
            <p className="text-xs font-semibold text-text-secondary">
              Top products &amp; bundles
            </p>
            {topItems.length === 0 ? (
              <p className="text-xs text-text-muted">
                No product sales data in the selected range yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {topItems.slice(0, 4).map((item) => (
                  <div
                    key={item.itemId}
                    className="rounded-lg border border-[var(--border-subtle)] bg-surface-elevated px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-medium text-text-primary truncate">
                      {item.title}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-text-secondary">
                      {item.orders} sold
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Shopify-style Setup Checklist */}
        <section className="lg:col-span-4 admin-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-text-primary">
                Launch setup guide
              </h2>
              <p className="text-xs text-text-secondary">
                {readyCount} of {checklistItems.length} production systems ready
              </p>
            </div>
            <Link
              href="/settings"
              className="text-xs font-medium text-accent-warm hover:underline"
            >
              Settings
            </Link>
          </div>

          <div className="h-1.5 w-full rounded-full bg-surface-elevated overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all"
              style={{
                width: `${Math.round((readyCount / checklistItems.length) * 100)}%`,
              }}
            />
          </div>

          <div className="space-y-2.5">
            {checklistItems.map((item) => (
              <div
                key={item.label}
                className="flex items-start gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-surface-elevated/60 p-2.5"
              >
                {item.ready ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <CircleAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium text-text-primary">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-text-muted">{item.hint}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Quick Shortcuts */}
      <section className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <Link
          href="/catalog/edit?id=new"
          className="admin-card rounded-xl p-3.5 hover:border-[var(--border-hover)] transition flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold">Add product or bundle</p>
            <p className="text-[11px] text-text-secondary">
              2-column editor + private .zip upload
            </p>
          </div>
          <Package className="h-4 w-4 text-accent-warm shrink-0" />
        </Link>

        <Link
          href="/orders"
          className="admin-card rounded-xl p-3.5 hover:border-[var(--border-hover)] transition flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold">Fulfill &amp; support orders</p>
            <p className="text-[11px] text-text-secondary">
              Resend receipts or reset download limits
            </p>
          </div>
          <KeyRound className="h-4 w-4 text-accent-warm shrink-0" />
        </Link>

        <Link
          href="/customers"
          className="admin-card rounded-xl p-3.5 hover:border-[var(--border-hover)] transition flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold">Customer directory</p>
            <p className="text-[11px] text-text-secondary">
              Inspect buyer spend &amp; account status
            </p>
          </div>
          <ShoppingBag className="h-4 w-4 text-accent-warm shrink-0" />
        </Link>

        <Link
          href="/promos"
          className="admin-card rounded-xl p-3.5 hover:border-[var(--border-hover)] transition flex items-center justify-between"
        >
          <div>
            <p className="text-xs font-semibold">Scoped promo codes</p>
            <p className="text-[11px] text-text-secondary">
              Apply discounts to selected products only
            </p>
          </div>
          <Tag className="h-4 w-4 text-accent-warm shrink-0" />
        </Link>
      </section>

      {/* Recent Orders & Security Audit Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 admin-card rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent orders</h2>
            <Link
              href="/orders"
              className="text-xs font-medium text-accent-warm hover:underline"
            >
              View all orders
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="text-xs text-text-muted py-6 text-center">
              No orders recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {recentOrders.map((ord) => (
                <Link
                  key={ord.id}
                  href={`/orders?q=${encodeURIComponent(ord.order_code)}`}
                  className="py-2.5 flex items-center justify-between gap-3 hover:bg-surface-elevated px-2 -mx-2 rounded-lg transition text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-mono font-semibold text-text-primary">
                      {ord.order_code}
                    </p>
                    <p className="text-[11px] text-text-secondary truncate">
                      {ord.buyer_email || "No buyer email"}
                    </p>
                  </div>
                  <div className="text-right shrink-0 flex items-center gap-2.5">
                    <span className="font-semibold text-text-primary">
                      {ord.currency} {ord.total_amount}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                      style={{
                        backgroundColor:
                          ord.status === "paid"
                            ? "var(--polaris-green-bg)"
                            : "var(--polaris-amber-bg)",
                        color:
                          ord.status === "paid"
                            ? "var(--polaris-green-text)"
                            : "var(--polaris-amber-text)",
                      }}
                    >
                      {ord.status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 admin-card rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold inline-flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-accent-warm" />
              <span>Security &amp; operator feed</span>
            </h2>
            <Link
              href="/subscribers"
              className="text-xs font-medium text-accent-warm hover:underline"
            >
              View logs
            </Link>
          </div>

          {recentAudits.length === 0 ? (
            <p className="text-xs text-text-muted py-6 text-center">
              No audit events recorded yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {recentAudits.map((log) => (
                <div
                  key={log.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-surface-elevated/60 px-3 py-2 text-[11px] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-text-primary truncate">
                      {log.event_type}
                    </p>
                    {log.reason && (
                      <p className="text-text-muted truncate">{log.reason}</p>
                    )}
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium"
                    style={{
                      backgroundColor: log.success
                        ? "var(--polaris-green-bg)"
                        : "var(--polaris-red-bg)",
                      color: log.success
                        ? "var(--polaris-green-text)"
                        : "var(--polaris-red-text)",
                    }}
                  >
                    {log.success ? "OK" : "Denied"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
