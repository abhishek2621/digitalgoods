/**
 * ============================================================================
 * FILE: admin-portal/src/app/subscribers/page.tsx
 * PURPOSE: Newsletter Subscribers + CSV Export & Security Audit Log Viewer.
 * ============================================================================
 */
"use client";

import { useEffect, useState } from "react";
import { Download, Mail, ShieldCheck } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAdminAuth } from "@/context/AdminAuthContext";
import {
  fetchAdminAuditLogs,
  fetchAdminSubscribers,
  type AdminAuditRow,
  type AdminSubscriberRow,
} from "@/services/adminService";

export default function AdminSubscribersPage() {
  const { isAdmin } = useAdminAuth();
  const [subscribers, setSubscribers] = useState<AdminSubscriberRow[]>([]);
  const [logs, setLogs] = useState<AdminAuditRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    Promise.all([fetchAdminSubscribers(), fetchAdminAuditLogs()])
      .then(([subRes, auditRes]) => {
        if (!active) return;
        setSubscribers(subRes.subscribers);
        setLogs(auditRes.logs);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const isSubscribed = (s: AdminSubscriberRow) =>
    s.status === "subscribed" || s.status === "active";

  const exportCsv = () => {
    const activeRows = subscribers.filter(isSubscribed);
    const lines = [
      "email,status,source,subscribed_at",
      ...activeRows.map(
        (s) => `${s.email},${s.status},${s.source},${s.subscribed_at}`
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "digitalgoods-active-subscribers.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const activeCount = subscribers.filter(isSubscribed).length;

  return (
    <AdminShell
      title="Marketing & Audits"
      subtitle="Export subscribed newsletter emails and inspect security/operator audit events."
      actions={
        <button
          type="button"
          onClick={exportCsv}
          disabled={activeCount === 0}
          className="polaris-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export Active CSV ({activeCount})</span>
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 admin-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold inline-flex items-center gap-2">
              <Mail className="h-4 w-4 text-accent-warm" />
              <span>Newsletter Subscribers ({subscribers.length})</span>
            </h2>
          </div>

          {loading ? (
            <p className="text-xs text-text-muted py-6 text-center">
              Loading subscribers...
            </p>
          ) : subscribers.length === 0 ? (
            <p className="text-xs text-text-muted py-6 text-center">
              No subscribers recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] max-h-[520px] overflow-y-auto">
              {subscribers.map((sub) => (
                <div
                  key={sub.id}
                  className="py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-text-primary truncate">
                      {sub.email}
                    </p>
                    <p className="text-[10px] text-text-muted">
                      Source: {sub.source} · {sub.subscribed_at.slice(0, 10)}
                    </p>
                  </div>
                  <span
                    className="rounded-full px-2 py-0.5 font-mono text-[10px]"
                    style={{
                      backgroundColor: isSubscribed(sub)
                        ? "var(--polaris-green-bg)"
                        : "var(--bg-surface-elevated)",
                      color: isSubscribed(sub)
                        ? "var(--polaris-green-text)"
                        : "var(--text-muted)",
                    }}
                  >
                    {sub.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 admin-card rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-semibold inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--accent-verified)]" />
            <span>Recent Security &amp; Audit Events</span>
          </h2>

          {loading ? (
            <p className="text-xs text-text-muted py-6 text-center">
              Loading audit trail...
            </p>
          ) : logs.length === 0 ? (
            <p className="text-xs text-text-muted py-6 text-center">
              No audit logs recorded yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-[520px] overflow-y-auto">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-canvas px-3 py-2 flex items-center justify-between gap-3 text-[11px]"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-text-primary truncate">
                      {log.event_type}
                    </p>
                    <p className="text-[10px] text-text-muted truncate">
                      {log.created_at} {log.reason ? `· ${log.reason}` : ""}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] ${
                      log.success
                        ? "bg-[var(--accent-verified)]/15 text-[var(--accent-verified)]"
                        : "bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {log.success ? "SUCCESS" : "DENIED"}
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
