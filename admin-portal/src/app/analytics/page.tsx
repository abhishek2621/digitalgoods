/**
 * ============================================================================
 * FILE: admin-portal/src/app/analytics/page.tsx
 * PURPOSE: Shopify-inspired Analytics dashboard — multi-currency revenue breakdown,
 *          daily sales chart, paid vs freebie conversion split, and top products.
 * ============================================================================
 */
"use client";

import { useEffect, useState } from "react";
import { BarChart3, Download, KeyRound, ShoppingBag, TrendingUp } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAdminAuth } from "@/context/AdminAuthContext";
import {
  fetchAdminOverview,
  type AdminDailySeriesPoint,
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

export default function AdminAnalyticsPage() {
  const { isAdmin } = useAdminAuth();
  const [range, setRange] = useState<"7d" | "30d" | "90d" | "all">("30d");
  const [stats, setStats] = useState<AdminOverviewStats>(EMPTY_STATS);
  const [dailySeries, setDailySeries] = useState<AdminDailySeriesPoint[]>([]);
  const [topItems, setTopItems] = useState<AdminTopItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    fetchAdminOverview(range)
      .then((res) => {
        if (!active) return;
        setStats(res.stats);
        setDailySeries(res.dailySeries ?? []);
        setTopItems(res.topItems ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, range]);

  const paidCheckouts = Math.max(0, stats.paidOrders - stats.freebieOrders);
  const maxOrders = Math.max(1, ...dailySeries.map((d) => d.orders));
  const currencyEntries = Object.entries(stats.revenueByCurrency);

  return (
    <AdminShell
      title="Analytics"
      subtitle="Revenue breakdown by currency, checkout mix, and top-performing digital packs."
      actions={
        <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-surface p-0.5">
          {(["7d", "30d", "90d", "all"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setLoading(true);
                setRange(r);
              }}
              className={`rounded-md px-3 py-1 text-xs font-medium cursor-pointer ${
                range === r
                  ? "bg-[var(--bg-pill-active)] text-[var(--text-inverse)]"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {r === "all" ? "All time" : r.toUpperCase()}
            </button>
          ))}
        </div>
      }
    >
      {/* Metric Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="admin-card rounded-xl p-4 space-y-1">
          <p className="text-xs text-text-secondary flex items-center justify-between">
            <span>Paid checkouts</span>
            <TrendingUp className="h-4 w-4 text-accent-warm" />
          </p>
          <p className="text-2xl font-semibold">{paidCheckouts}</p>
          <p className="text-[11px] text-text-muted">
            {stats.pendingOrders} pending/abandoned checkouts
          </p>
        </div>

        <div className="admin-card rounded-xl p-4 space-y-1">
          <p className="text-xs text-text-secondary flex items-center justify-between">
            <span>Free starter unlocks</span>
            <ShoppingBag className="h-4 w-4 text-text-muted" />
          </p>
          <p className="text-2xl font-semibold">{stats.freebieOrders}</p>
          <p className="text-[11px] text-text-muted">
            Authenticated freebie acquisitions
          </p>
        </div>

        <div className="admin-card rounded-xl p-4 space-y-1">
          <p className="text-xs text-text-secondary flex items-center justify-between">
            <span>Archive downloads</span>
            <Download className="h-4 w-4 text-accent-warm" />
          </p>
          <p className="text-2xl font-semibold">{stats.totalDownloads}</p>
          <p className="text-[11px] text-text-muted">
            Signed 5-min zip downloads issued
          </p>
        </div>

        <div className="admin-card rounded-xl p-4 space-y-1">
          <p className="text-xs text-text-secondary flex items-center justify-between">
            <span>License integrity</span>
            <KeyRound className="h-4 w-4 text-text-muted" />
          </p>
          <p className="text-2xl font-semibold">
            {stats.activeLicenses} active
          </p>
          <p className="text-[11px] text-text-muted">
            {stats.revokedLicenses} revoked license keys
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Daily Chart */}
        <section className="lg:col-span-8 admin-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-accent-warm" />
              <span>Daily order volume</span>
            </h2>
            {loading && (
              <span className="text-[11px] font-mono text-text-muted">
                Updating...
              </span>
            )}
          </div>

          {dailySeries.length === 0 ? (
            <div className="h-56 rounded-lg border border-dashed border-[var(--border-subtle)] bg-surface-elevated flex items-center justify-center text-xs text-text-muted">
              No daily order points in this period yet.
            </div>
          ) : (
            <div className="h-56 flex items-end gap-2 pt-4 border-b border-[var(--border-subtle)] pb-2">
              {dailySeries.map((pt) => {
                const h = Math.max(10, Math.round((pt.orders / maxOrders) * 100));
                return (
                  <div
                    key={pt.date}
                    title={`${pt.date}: ${pt.orders} orders ($${pt.revenueUsd} / ₹${pt.revenueInr})`}
                    className="flex-1 flex flex-col items-center gap-1 group min-w-[12px]"
                  >
                    <span className="text-[10px] font-mono text-text-muted opacity-0 group-hover:opacity-100">
                      {pt.orders}
                    </span>
                    <div
                      style={{ height: `${h}%` }}
                      className="w-full max-w-[28px] rounded-t-md bg-emerald-600 hover:bg-emerald-500 transition-all"
                    />
                    <span className="text-[9px] font-mono text-text-muted">
                      {pt.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Currency Breakdown */}
        <section className="lg:col-span-4 admin-card rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold">Revenue by currency</h2>
          {currencyEntries.length === 0 ? (
            <p className="text-xs text-text-muted py-8 text-center">
              No settled multi-currency payments yet.
            </p>
          ) : (
            <div className="space-y-3">
              {currencyEntries.map(([curr, amt]) => (
                <div
                  key={curr}
                  className="rounded-lg border border-[var(--border-subtle)] bg-surface-elevated p-3 flex items-center justify-between"
                >
                  <span className="font-mono text-xs font-semibold">{curr}</span>
                  <span className="text-sm font-semibold">
                    {amt.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Top Selling Products Table */}
      <section className="admin-card rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)]">
          <h2 className="text-sm font-semibold">Top products &amp; bundles</h2>
        </div>

        {topItems.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-text-muted">
            No item sales recorded in this date window yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-surface-elevated text-text-secondary">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Product / Bundle</th>
                  <th className="px-5 py-2.5 font-medium">Orders</th>
                  <th className="px-5 py-2.5 font-medium">USD Revenue</th>
                  <th className="px-5 py-2.5 font-medium">INR Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {topItems.map((item) => (
                  <tr key={item.itemId} className="hover:bg-surface-hover">
                    <td className="px-5 py-3 font-medium text-text-primary">
                      {item.title}
                    </td>
                    <td className="px-5 py-3 font-mono">{item.orders}</td>
                    <td className="px-5 py-3 font-mono">
                      ${item.revenueUsd.toFixed(2)}
                    </td>
                    <td className="px-5 py-3 font-mono">
                      ₹{item.revenueInr.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AdminShell>
  );
}
