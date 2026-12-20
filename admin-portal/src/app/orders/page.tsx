/**
 * ============================================================================
 * FILE: admin-portal/src/app/orders/page.tsx
 * PURPOSE: Shopify-inspired Orders & Licenses Manager — status tabs, search,
 *          clickable Order Detail slide-over drawer with Resend Receipt,
 *          Reset Download Quota (`0/5`), and License Revoke / Restore controls.
 * ============================================================================
 */
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  KeyRound,
  Mail,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAdminAuth } from "@/context/AdminAuthContext";
import {
  fetchAdminLicenses,
  fetchAdminOrderDetail,
  fetchAdminOrders,
  resendAdminOrderReceipt,
  resetAdminLicenseDownloads,
  setAdminLicenseRevoked,
  type AdminLicenseRow,
  type AdminOrderRow,
} from "@/services/adminService";

type OrderTab = "all" | "paid" | "pending" | "licenses";

type OrderDetailData = Awaited<ReturnType<typeof fetchAdminOrderDetail>>;

function AdminOrdersContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const { isAdmin } = useAdminAuth();

  const [tab, setTab] = useState<OrderTab>("all");
  const [search, setSearch] = useState(initialQuery);
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [licenses, setLicenses] = useState<AdminLicenseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [drawerDetail, setDrawerDetail] = useState<OrderDetailData | null>(
    null
  );
  const [resendingReceipt, setResendingReceipt] = useState(false);

  const statusFilter = tab === "paid" || tab === "pending" ? tab : "all";

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordRes, licRes] = await Promise.all([
        fetchAdminOrders(search, statusFilter),
        fetchAdminLicenses(search),
      ]);
      setOrders(ordRes.orders);
      setLicenses(licRes.licenses);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    Promise.all([
      fetchAdminOrders(search, statusFilter),
      fetchAdminLicenses(search),
    ])
      .then(([ordRes, licRes]) => {
        if (!active) return;
        setOrders(ordRes.orders);
        setLicenses(licRes.licenses);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, search, statusFilter]);

  const openOrderDrawer = async (orderId: string) => {
    setDrawerOpen(true);
    setDrawerLoading(true);
    setDrawerDetail(null);
    try {
      const detail = await fetchAdminOrderDetail(orderId);
      setDrawerDetail(detail);
    } catch (err) {
      setMessage({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to load order details.",
      });
      setDrawerOpen(false);
    } finally {
      setDrawerLoading(false);
    }
  };

  const handleToggleRevoke = async (lic: AdminLicenseRow) => {
    const nextRevoked = !lic.revoked_at;
    setTogglingId(lic.id);
    setMessage(null);
    try {
      await setAdminLicenseRevoked(lic.id, nextRevoked);
      setMessage({
        type: "ok",
        text: `${lic.license_key} has been ${
          nextRevoked ? "revoked" : "restored"
        }.`,
      });
      await loadData();
      if (drawerDetail) {
        const refreshed = await fetchAdminOrderDetail(drawerDetail.order.id);
        setDrawerDetail(refreshed);
      }
    } catch (err) {
      setMessage({
        type: "err",
        text:
          err instanceof Error ? err.message : "Failed to update license.",
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleResetDownloads = async (lic: AdminLicenseRow) => {
    setTogglingId(lic.id);
    setMessage(null);
    try {
      await resetAdminLicenseDownloads(lic.id);
      setMessage({
        type: "ok",
        text: `Download quota reset to 0/${lic.max_downloads} for ${lic.license_key}.`,
      });
      await loadData();
      if (drawerDetail) {
        const refreshed = await fetchAdminOrderDetail(drawerDetail.order.id);
        setDrawerDetail(refreshed);
      }
    } catch (err) {
      setMessage({
        type: "err",
        text:
          err instanceof Error
            ? err.message
            : "Failed to reset download quota.",
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleResendReceipt = async (orderId: string) => {
    setResendingReceipt(true);
    setMessage(null);
    try {
      await resendAdminOrderReceipt(orderId);
      setMessage({
        type: "ok",
        text: "Order receipt & license key email queued via Resend.",
      });
      const refreshed = await fetchAdminOrderDetail(orderId);
      setDrawerDetail(refreshed);
      await loadData();
    } catch (err) {
      setMessage({
        type: "err",
        text:
          err instanceof Error ? err.message : "Unable to resend receipt email.",
      });
    } finally {
      setResendingReceipt(false);
    }
  };

  return (
    <AdminShell
      title="Orders"
      subtitle="Verify Razorpay settlements, inspect line items, resend email receipts, and manage download quotas."
      actions={
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="polaris-btn-secondary inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
          />
          <span>Refresh</span>
        </button>
      }
    >
      {message && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2 ${
            message.type === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message.text}</span>
        </div>
      )}

      {/* Shopify Index Card */}
      <div className="admin-card rounded-xl overflow-hidden">
        <div className="border-b border-[var(--border-subtle)] px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { key: "all", label: "All orders" },
                { key: "paid", label: "Paid" },
                { key: "pending", label: "Pending" },
                { key: "licenses", label: `Licenses (${licenses.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  tab === t.key
                    ? "bg-surface-elevated text-text-primary font-semibold border border-[var(--border-subtle)]"
                    : "text-text-secondary hover:bg-surface-elevated/60"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="h-3.5 w-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search #KV order, buyer email, license key..."
              className="admin-input w-full h-8 rounded-lg pl-8 pr-3 text-xs"
            />
          </div>
        </div>

        {loading ? (
          <p className="p-10 text-center text-xs text-text-muted">
            Loading orders and license keys...
          </p>
        ) : tab !== "licenses" ? (
          orders.length === 0 ? (
            <p className="p-10 text-center text-xs text-text-muted">
              No matching orders found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-surface-elevated text-text-secondary">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Order</th>
                    <th className="px-4 py-2.5 font-medium">Customer</th>
                    <th className="px-4 py-2.5 font-medium">Payment</th>
                    <th className="px-4 py-2.5 font-medium">Total</th>
                    <th className="px-4 py-2.5 font-medium">Email receipt</th>
                    <th className="px-4 py-2.5 font-medium text-right">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {orders.map((ord) => (
                    <tr
                      key={ord.id}
                      onClick={() => openOrderDrawer(ord.id)}
                      className="hover:bg-surface-hover cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-semibold text-text-primary">
                        {ord.order_code}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-text-primary">
                          {ord.buyer_email || "—"}
                        </p>
                        <p className="text-[11px] text-text-muted">
                          {(ord.order_items ?? []).length} item(s)
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize"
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
                      </td>
                      <td className="px-4 py-3 font-mono font-medium">
                        {ord.currency} {ord.total_amount}
                        {ord.promo_code && (
                          <span className="ml-1.5 rounded bg-surface-elevated border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10px] text-accent-warm">
                            {ord.promo_code}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-text-secondary">
                        {ord.receipt_sent_at ? (
                          <span className="inline-flex items-center gap-1 text-accent-warm">
                            <Mail className="h-3.5 w-3.5" />
                            <span>Sent</span>
                          </span>
                        ) : (
                          <span className="text-text-muted">Not sent</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-accent-warm">
                        Inspect →
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : licenses.length === 0 ? (
          <p className="p-10 text-center text-xs text-text-muted">
            No licenses issued yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-surface-elevated text-text-secondary">
                <tr>
                  <th className="px-4 py-2.5 font-medium">License Key</th>
                  <th className="px-4 py-2.5 font-medium">Asset</th>
                  <th className="px-4 py-2.5 font-medium">Tier</th>
                  <th className="px-4 py-2.5 font-medium">Downloads</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {licenses.map((lic) => {
                  const revoked = Boolean(lic.revoked_at);
                  return (
                    <tr key={lic.id} className="hover:bg-surface-hover">
                      <td className="px-4 py-3 font-mono font-medium">
                        {lic.license_key}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-text-primary">
                          {lic.title}
                        </p>
                        <p className="text-[11px] text-text-muted">
                          {lic.orders?.order_code ?? "—"} ·{" "}
                          {lic.orders?.buyer_email ?? ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 uppercase font-mono text-[11px]">
                        {lic.license_tier}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {lic.downloads_used}/{lic.max_downloads}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: revoked
                              ? "var(--polaris-red-bg)"
                              : "var(--polaris-green-bg)",
                            color: revoked
                              ? "var(--polaris-red-text)"
                              : "var(--polaris-green-text)",
                          }}
                        >
                          {revoked ? "Revoked" : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={
                              togglingId === lic.id || lic.downloads_used === 0
                            }
                            onClick={() => handleResetDownloads(lic)}
                            className="polaris-btn-secondary h-7 rounded-md px-2 text-[11px] font-medium cursor-pointer disabled:opacity-40"
                          >
                            Reset 0/{lic.max_downloads}
                          </button>
                          <button
                            type="button"
                            disabled={togglingId === lic.id}
                            onClick={() => handleToggleRevoke(lic)}
                            className="polaris-btn-secondary h-7 rounded-md px-2.5 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            {revoked ? (
                              <>
                                <RotateCcw className="h-3 w-3" />
                                <span>Restore</span>
                              </>
                            ) : (
                              <>
                                <Ban className="h-3 w-3 text-rose-500" />
                                <span>Revoke</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Shopify Order Detail Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full max-w-xl bg-surface h-full border-l border-[var(--border-subtle)] flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div>
                <p className="text-[11px] font-mono text-text-muted uppercase">
                  Order Details
                </p>
                <h2 className="text-base font-semibold font-mono">
                  {drawerDetail?.order.order_code ?? "Loading..."}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close drawer"
                className="p-1.5 rounded-lg hover:bg-surface-elevated cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {drawerLoading || !drawerDetail ? (
                <p className="text-xs text-text-muted py-12 text-center">
                  Loading full order timeline and licenses...
                </p>
              ) : (
                <>
                  {/* Customer & Settlement Summary */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-surface-elevated p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-text-secondary">Customer Email</span>
                      <span className="font-medium text-text-primary">
                        {drawerDetail.order.buyer_email || "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-text-secondary">Total Settled</span>
                      <span className="font-mono font-semibold text-text-primary">
                        {drawerDetail.order.currency}{" "}
                        {drawerDetail.order.total_amount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-text-secondary">
                        Razorpay Payment ID
                      </span>
                      <span className="font-mono text-text-muted">
                        {drawerDetail.order.razorpay_payment_id ?? "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                      <span className="text-text-secondary">
                        Receipt Delivery
                      </span>
                      <button
                        type="button"
                        disabled={
                          resendingReceipt ||
                          drawerDetail.order.status !== "paid"
                        }
                        onClick={() =>
                          handleResendReceipt(drawerDetail.order.id)
                        }
                        className="polaris-btn-secondary h-7 rounded-md px-2.5 text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                      >
                        <Send className="h-3 w-3" />
                        <span>
                          {resendingReceipt
                            ? "Sending..."
                            : drawerDetail.order.receipt_sent_at
                              ? "Resend Email Receipt"
                              : "Send Email Receipt"}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Line Items */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                      Line Items ({drawerDetail.order.order_items?.length ?? 0})
                    </h3>
                    <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)]">
                      {(drawerDetail.order.order_items ?? []).map((item) => (
                        <div
                          key={item.id}
                          className="p-3.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-medium text-text-primary">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-text-muted uppercase font-mono">
                              {item.license_tier} license ·{" "}
                              {item.file_count_and_size}
                            </p>
                          </div>
                          <span className="font-mono text-text-primary">
                            {drawerDetail.order.currency}{" "}
                            {(
                              item.unit_amount_minor /
                              (drawerDetail.order.currency === "JPY" ? 1 : 100)
                            ).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Issued License Keys */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-text-secondary uppercase tracking-wider flex items-center gap-1.5">
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>
                        Issued License Keys ({drawerDetail.licenses.length})
                      </span>
                    </h3>
                    <div className="space-y-2.5">
                      {drawerDetail.licenses.map((lic) => {
                        const revoked = Boolean(lic.revoked_at);
                        return (
                          <div
                            key={lic.id}
                            className="rounded-xl border border-[var(--border-subtle)] p-3.5 space-y-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-text-primary">
                                {lic.license_key}
                              </span>
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                                style={{
                                  backgroundColor: revoked
                                    ? "var(--polaris-red-bg)"
                                    : "var(--polaris-green-bg)",
                                  color: revoked
                                    ? "var(--polaris-red-text)"
                                    : "var(--polaris-green-text)",
                                }}
                              >
                                {revoked ? "Revoked" : "Active"}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-text-secondary">
                              <span>
                                Downloads: {lic.downloads_used}/
                                {lic.max_downloads}
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={
                                    togglingId === lic.id ||
                                    lic.downloads_used === 0
                                  }
                                  onClick={() => handleResetDownloads(lic)}
                                  className="polaris-btn-secondary h-7 rounded-md px-2 text-[11px] cursor-pointer disabled:opacity-40"
                                >
                                  Reset Quota
                                </button>
                                <button
                                  type="button"
                                  disabled={togglingId === lic.id}
                                  onClick={() => handleToggleRevoke(lic)}
                                  className="polaris-btn-secondary h-7 rounded-md px-2 text-[11px] cursor-pointer"
                                >
                                  {revoked ? "Restore Key" : "Revoke Key"}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-canvas text-xs text-text-muted font-mono">
          Loading orders workspace...
        </div>
      }
    >
      <AdminOrdersContent />
    </Suspense>
  );
}
