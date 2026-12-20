/**
 * ============================================================================
 * FILE: admin-portal/src/app/customers/page.tsx
 * PURPOSE: Shopify Polaris Customers Directory — browse registered profiles,
 *          inspect paid order count, lifetime spend, active licenses, and
 *          suspend or reactivate buyer accounts.
 * ============================================================================
 */
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, RefreshCw, Search, ShieldBan, UserCheck } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAdminAuth } from "@/context/AdminAuthContext";
import {
  fetchAdminCustomers,
  setAdminCustomerStatus,
  type AdminCustomerRow,
} from "@/services/adminService";

function AdminCustomersContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";
  const { isAdmin } = useAdminAuth();

  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [search, setSearch] = useState(initialQ);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminCustomers(search, statusFilter);
      setCustomers(res.customers);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    fetchAdminCustomers(search, statusFilter)
      .then((res) => {
        if (active) setCustomers(res.customers);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, search, statusFilter]);

  const handleStatusToggle = async (cust: AdminCustomerRow) => {
    const nextStatus = cust.status === "active" ? "suspended" : "active";
    setBusyId(cust.id);
    setFeedback(null);
    try {
      await setAdminCustomerStatus(cust.id, nextStatus);
      setFeedback({
        type: "ok",
        text: `Updated ${cust.email ?? cust.phone_e164 ?? cust.id} to ${nextStatus}.`,
      });
      await loadCustomers();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to update customer.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminShell
      title="Customers"
      subtitle="Registered buyer accounts, order history counts, license holdings, and account status."
      actions={
        <button
          type="button"
          onClick={loadCustomers}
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
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2 ${
            feedback.type === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="admin-card rounded-xl overflow-hidden">
        <div className="border-b border-[var(--border-subtle)] px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            {(["all", "active", "suspended"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                  statusFilter === st
                    ? "bg-surface-elevated text-text-primary font-semibold border border-[var(--border-subtle)]"
                    : "text-text-secondary hover:bg-surface-elevated/60"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="h-3.5 w-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone..."
              className="admin-input w-full h-8 rounded-lg pl-8 pr-3 text-xs"
            />
          </div>
        </div>

        {loading ? (
          <p className="p-10 text-center text-xs text-text-muted">
            Loading customers directory...
          </p>
        ) : customers.length === 0 ? (
          <p className="p-10 text-center text-xs text-text-muted">
            No customer profiles found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-surface-elevated text-text-secondary">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Customer</th>
                  <th className="px-4 py-2.5 font-medium">Role</th>
                  <th className="px-4 py-2.5 font-medium">Orders</th>
                  <th className="px-4 py-2.5 font-medium">Lifetime spend</th>
                  <th className="px-4 py-2.5 font-medium">Active licenses</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {customers.map((cust) => {
                  const spendParts = Object.entries(cust.spendByCurrency);
                  const spendText =
                    spendParts.length > 0
                      ? spendParts
                          .map(([c, amt]) => `${c} ${amt.toLocaleString()}`)
                          .join(" · ")
                      : "$0";
                  return (
                    <tr key={cust.id} className="hover:bg-surface-hover">
                      <td className="px-4 py-3">
                        <p className="font-medium text-text-primary">
                          {cust.full_name || "Unnamed Buyer"}
                        </p>
                        <p className="text-[11px] font-mono text-text-muted">
                          {cust.email ?? cust.phone_e164 ?? cust.id}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="rounded-md px-2 py-0.5 text-[11px] font-mono uppercase"
                          style={{
                            backgroundColor:
                              cust.role === "admin"
                                ? "var(--polaris-blue-bg)"
                                : "var(--bg-surface-elevated)",
                            color:
                              cust.role === "admin"
                                ? "var(--polaris-blue-text)"
                                : "var(--text-secondary)",
                          }}
                        >
                          {cust.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono">{cust.ordersCount}</td>
                      <td className="px-4 py-3 font-mono">{spendText}</td>
                      <td className="px-4 py-3 font-mono">
                        {cust.activeLicensesCount}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize"
                          style={{
                            backgroundColor:
                              cust.status === "active"
                                ? "var(--polaris-green-bg)"
                                : "var(--polaris-red-bg)",
                            color:
                              cust.status === "active"
                                ? "var(--polaris-green-text)"
                                : "var(--polaris-red-text)",
                          }}
                        >
                          {cust.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {cust.role === "admin" ? (
                          <span className="text-[11px] text-text-muted">
                            Protected operator
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === cust.id}
                            onClick={() => handleStatusToggle(cust)}
                            className="polaris-btn-secondary h-7 rounded-md px-2.5 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            {cust.status === "active" ? (
                              <>
                                <ShieldBan className="h-3 w-3 text-rose-500" />
                                <span>Suspend</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3 w-3 text-emerald-600" />
                                <span>Reactivate</span>
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}

export default function AdminCustomersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-canvas text-xs text-text-muted font-mono">
          Loading customers...
        </div>
      }
    >
      <AdminCustomersContent />
    </Suspense>
  );
}
