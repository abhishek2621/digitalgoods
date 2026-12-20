/**
 * ============================================================================
 * FILE: admin-portal/src/app/promos/page.tsx
 * PURPOSE: Product-Scoped Promo Code Manager — create, edit, activate/disable,
 *          and target discount codes globally OR strictly to selected products.
 * ============================================================================
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Tag, Trash2, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAdminAuth } from "@/context/AdminAuthContext";
import {
  deleteAdminPromo,
  fetchAdminCatalog,
  fetchAdminPromos,
  upsertAdminPromo,
  type AdminCatalogItem,
  type AdminPromoRow,
} from "@/services/adminService";

interface PromoFormState {
  code: string;
  percentOff: string;
  label: string;
  isActive: boolean;
  expiresAt: string;
  scope: "all" | "selected";
  applicableItemIds: string[];
}

const DEFAULT_PROMO_FORM: PromoFormState = {
  code: "",
  percentOff: "20",
  label: "",
  isActive: true,
  expiresAt: "",
  scope: "selected",
  applicableItemIds: [],
};

export default function AdminPromosPage() {
  const { isAdmin } = useAdminAuth();
  const [promos, setPromos] = useState<AdminPromoRow[]>([]);
  const [catalogItems, setCatalogItems] = useState<AdminCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PromoFormState>(DEFAULT_PROMO_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const loadPromos = useCallback(async () => {
    setLoading(true);
    try {
      const [promoRes, catRes] = await Promise.all([
        fetchAdminPromos(),
        fetchAdminCatalog(),
      ]);
      setPromos(promoRes.promos);
      setCatalogItems(catRes.items);
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Unable to load promo codes.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    Promise.all([fetchAdminPromos(), fetchAdminCatalog()])
      .then(([promoRes, catRes]) => {
        if (!active) return;
        setPromos(promoRes.promos);
        setCatalogItems(catRes.items);
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: "err",
            text:
              err instanceof Error
                ? err.message
                : "Unable to load promo codes.",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const toggleItemSelection = (itemId: string) => {
    setForm((prev) => {
      const exists = prev.applicableItemIds.includes(itemId);
      return {
        ...prev,
        applicableItemIds: exists
          ? prev.applicableItemIds.filter((id) => id !== itemId)
          : [...prev.applicableItemIds, itemId],
      };
    });
  };

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await upsertAdminPromo({
        code: form.code.trim().toUpperCase(),
        percentOff: Number(form.percentOff),
        label: form.label.trim(),
        isActive: form.isActive,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
        scope: form.scope,
        applicableItemIds:
          form.scope === "selected" ? form.applicableItemIds : [],
      });
      setFeedback({
        type: "ok",
        text: `Promo "${form.code.trim().toUpperCase()}" saved.`,
      });
      setModalOpen(false);
      await loadPromos();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to save promo code.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (code: string) => {
    try {
      await deleteAdminPromo(code);
      setFeedback({ type: "ok", text: `Deleted promo "${code}".` });
      await loadPromos();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Delete failed.",
      });
    }
  };

  const openEdit = (p: AdminPromoRow) => {
    setForm({
      code: p.code,
      percentOff: String(p.percent_off),
      label: p.label,
      isActive: p.is_active,
      expiresAt: p.expires_at ? p.expires_at.slice(0, 10) : "",
      scope: p.scope ?? "all",
      applicableItemIds: p.applicable_item_ids ?? [],
    });
    setModalOpen(true);
  };

  const catalogById = new Map(catalogItems.map((i) => [i.id, i.title]));

  return (
    <AdminShell
      title="Discounts"
      subtitle="Create global discounts or restrict promo codes strictly to selected products & bundles."
      actions={
        <button
          type="button"
          onClick={() => {
            setForm(DEFAULT_PROMO_FORM);
            setModalOpen(true);
          }}
          className="polaris-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Create discount</span>
        </button>
      }
    >
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs flex items-center justify-between ${
            feedback.type === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full admin-card rounded-2xl p-10 text-center text-xs text-text-muted">
            Loading promo codes...
          </div>
        ) : promos.length === 0 ? (
          <div className="col-span-full admin-card rounded-2xl p-10 text-center text-xs text-text-muted">
            No promo codes configured in database yet.
          </div>
        ) : (
          promos.map((p) => (
            <div key={p.code} className="admin-card rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-2">
                    <Tag className="h-3.5 w-3.5 text-accent-warm" />
                    <span className="font-mono text-base font-bold text-text-primary">
                      {p.code}
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary mt-1">{p.label}</p>
                </div>

                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] ${
                    p.is_active
                      ? "bg-[var(--accent-verified)]/15 text-[var(--accent-verified)]"
                      : "bg-zinc-500/20 text-text-muted"
                  }`}
                >
                  {p.is_active ? `${p.percent_off}% OFF` : "DISABLED"}
                </span>
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-3 space-y-1.5 text-[11px]">
                <p className="font-mono uppercase text-[10px] text-text-muted">
                  Eligibility Scope
                </p>
                {p.scope === "selected" ? (
                  <div className="space-y-1">
                    <p className="text-accent-warm font-medium">
                      Only {p.applicable_item_ids.length} selected item(s):
                    </p>
                    <p className="text-text-secondary line-clamp-2">
                      {p.applicable_item_ids
                        .map((id) => catalogById.get(id) ?? id)
                        .join(", ")}
                    </p>
                  </div>
                ) : (
                  <p className="text-text-secondary">
                    Applies to all active products &amp; bundles
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="text-xs text-text-primary hover:text-accent-warm underline cursor-pointer"
                >
                  Edit &amp; Scope
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.code)}
                  className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Promo Builder Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <form
            onSubmit={handleSavePromo}
            className="admin-card w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-base font-semibold">
                Save Scoped Promo Code
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-text-muted hover:text-text-primary cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-text-secondary mb-1">
                  Promo Code
                </label>
                <input
                  required
                  value={form.code}
                  onChange={(e) =>
                    setForm({ ...form, code: e.target.value.toUpperCase() })
                  }
                  placeholder="AVATAR25"
                  className="admin-input h-9 w-full rounded-xl px-3 font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-text-secondary mb-1">
                  Discount % (1–90)
                </label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  required
                  value={form.percentOff}
                  onChange={(e) =>
                    setForm({ ...form, percentOff: e.target.value })
                  }
                  className="admin-input h-9 w-full rounded-xl px-3 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-text-secondary mb-1">Label</label>
                <input
                  required
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  placeholder="25% Off Selected Avatar Kits"
                  className="admin-input h-9 w-full rounded-xl px-3"
                />
              </div>
              <div>
                <label className="block text-text-secondary mb-1">
                  Optional Expiry Date
                </label>
                <input
                  type="date"
                  value={form.expiresAt}
                  onChange={(e) =>
                    setForm({ ...form, expiresAt: e.target.value })
                  }
                  className="admin-input h-9 w-full rounded-xl px-3 font-mono"
                />
              </div>
              <div className="flex items-end pb-1.5">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm({ ...form, isActive: e.target.checked })
                    }
                  />
                  <span>Active right now</span>
                </label>
              </div>
            </div>

            {/* Scope Selector */}
            <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)] text-xs">
              <p className="font-semibold text-text-primary">
                Apply Promo Code To:
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, scope: "selected" })}
                  className={`rounded-xl border px-3 py-2 text-left cursor-pointer ${
                    form.scope === "selected"
                      ? "border-accent-warm bg-accent-warm/10 text-text-primary"
                      : "border-[var(--border-subtle)] text-text-secondary"
                  }`}
                >
                  <p className="font-semibold">Selected Products Only</p>
                  <p className="text-[10px] text-text-muted">
                    Applies strictly to checked SKUs
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, scope: "all" })}
                  className={`rounded-xl border px-3 py-2 text-left cursor-pointer ${
                    form.scope === "all"
                      ? "border-accent-warm bg-accent-warm/10 text-text-primary"
                      : "border-[var(--border-subtle)] text-text-secondary"
                  }`}
                >
                  <p className="font-semibold">All Catalog Items</p>
                  <p className="text-[10px] text-text-muted">
                    Storewide order discount
                  </p>
                </button>
              </div>

              {form.scope === "selected" && (
                <div className="max-h-52 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-canvas p-2.5 space-y-1.5">
                  {catalogItems.length === 0 ? (
                    <p className="text-[11px] text-text-muted p-2">
                      No catalog items loaded from DB yet.
                    </p>
                  ) : (
                    catalogItems.map((item) => {
                      const checked = form.applicableItemIds.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 hover:bg-surface cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleItemSelection(item.id)}
                            />
                            <span className="truncate">{item.title}</span>
                          </span>
                          <span className="font-mono text-[10px] text-text-muted shrink-0">
                            {item.item_type}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-full border border-[var(--border-subtle)] px-4 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-9 items-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 text-xs font-semibold text-[var(--text-inverse)] cursor-pointer disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Promo Code</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
