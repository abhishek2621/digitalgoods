/**
 * ============================================================================
 * FILE: admin-portal/src/app/catalog/page.tsx
 * PURPOSE: Shopify Polaris Products Index Table — status filter tabs
 *          (All, Active, Draft, Bundles, Freebies), multi-row checkboxes with
 *          Bulk Activate / Draft actions, and links to the 2-column editor.
 * ============================================================================
 */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileArchive,
  Plus,
  Search,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAdminAuth } from "@/context/AdminAuthContext";
import {
  bulkToggleAdminCatalogStatus,
  fetchAdminCatalog,
  toggleAdminCatalogStatus,
  type AdminCatalogItem,
} from "@/services/adminService";

type CatalogTab = "all" | "active" | "draft" | "bundles" | "freebies";

const STATUS_TABS: { key: CatalogTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "draft", label: "Draft" },
  { key: "bundles", label: "Bundles" },
  { key: "freebies", label: "Freebies" },
];

export default function AdminCatalogPage() {
  const { isAdmin } = useAdminAuth();
  const [items, setItems] = useState<AdminCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<CatalogTab>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminCatalog();
      setItems(res.items);
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to load catalog.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    fetchAdminCatalog()
      .then((res) => {
        if (active) setItems(res.items);
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: "err",
            text:
              err instanceof Error ? err.message : "Failed to load catalog.",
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

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (activeTab === "active" && !item.is_active) return false;
      if (activeTab === "draft" && item.is_active) return false;
      if (activeTab === "bundles" && item.item_type !== "bundle") return false;
      if (activeTab === "freebies" && !item.is_free) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        (item.category ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, activeTab, search]);

  const allFilteredSelected =
    filteredItems.length > 0 &&
    filteredItems.every((item) => selectedIds.includes(item.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredItems.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...filteredItems.map((i) => i.id)]))
      );
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkStatus = async (nextActive: boolean) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    setFeedback(null);
    try {
      const res = await bulkToggleAdminCatalogStatus(selectedIds, nextActive);
      setItems((prev) =>
        prev.map((item) =>
          selectedIds.includes(item.id)
            ? { ...item, is_active: nextActive }
            : item
        )
      );
      setFeedback({
        type: "ok",
        text: `Updated ${res.updatedCount} items to ${
          nextActive ? "Active" : "Draft"
        }.`,
      });
      setSelectedIds([]);
    } catch (err) {
      setFeedback({
        type: "err",
        text:
          err instanceof Error ? err.message : "Bulk status update failed.",
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleSingleToggle = async (item: AdminCatalogItem) => {
    const next = !item.is_active;
    try {
      await toggleAdminCatalogStatus(item.id, next);
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, is_active: next } : row
        )
      );
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Status toggle failed.",
      });
    }
  };

  return (
    <AdminShell
      title="Products"
      subtitle="Manage storefront SKUs, pricing, visibility status, bundles, and private .zip archives."
      actions={
        <Link
          href="/catalog/edit?id=new"
          className="polaris-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add product</span>
        </Link>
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

      {/* Shopify Index Card */}
      <div className="admin-card rounded-xl overflow-hidden">
        {/* Status Filter Tabs + Search */}
        <div className="border-b border-[var(--border-subtle)] px-4 pt-3 pb-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  activeTab === tab.key
                    ? "bg-surface-elevated text-text-primary font-semibold border border-[var(--border-subtle)]"
                    : "text-text-secondary hover:bg-surface-elevated/60"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="h-3.5 w-3.5 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter products, slugs, categories..."
              className="admin-input w-full h-8 rounded-lg pl-8 pr-3 text-xs"
            />
          </div>
        </div>

        {/* Bulk Selection Bar */}
        {selectedIds.length > 0 && (
          <div className="border-b border-[var(--border-subtle)] bg-surface-elevated px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-text-primary">
              {selectedIds.length} selected
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkStatus(true)}
                className="polaris-btn-secondary h-7 rounded-md px-2.5 text-xs font-medium cursor-pointer"
              >
                Set as Active
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => handleBulkStatus(false)}
                className="polaris-btn-secondary h-7 rounded-md px-2.5 text-xs font-medium cursor-pointer"
              >
                Set as Draft
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-xs text-text-secondary hover:text-text-primary px-2 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <p className="p-10 text-center text-xs text-text-muted">
            Loading catalog inventory...
          </p>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-xs font-medium text-text-secondary">
              No products match the current filter.
            </p>
            <button
              type="button"
              onClick={loadCatalog}
              className="polaris-btn-secondary h-8 rounded-lg px-3 text-xs font-medium cursor-pointer"
            >
              Reload Catalog
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-surface-elevated text-text-secondary">
                <tr>
                  <th className="w-10 px-4 py-2.5">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all visible products"
                      className="rounded border-[var(--border-strong)] cursor-pointer"
                    />
                  </th>
                  <th className="px-3 py-2.5 font-medium">Product</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 font-medium">Type</th>
                  <th className="px-3 py-2.5 font-medium">Private .ZIP</th>
                  <th className="px-3 py-2.5 font-medium">Price</th>
                  <th className="px-4 py-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredItems.map((item) => {
                  const isSelected = selectedIds.includes(item.id);
                  const thumb = item.preview_media?.thumbnailUrl;
                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        isSelected
                          ? "bg-surface-elevated/80"
                          : "hover:bg-surface-hover"
                      }`}
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRow(item.id)}
                          aria-label={`Select ${item.title}`}
                          className="rounded border-[var(--border-strong)] cursor-pointer"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <div className="h-10 w-10 rounded-lg border border-[var(--border-subtle)] bg-surface-elevated overflow-hidden shrink-0 flex items-center justify-center text-[10px] font-mono text-text-muted">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb}
                                alt={item.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              "IMG"
                            )}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/catalog/edit?id=${encodeURIComponent(
                                item.id
                              )}`}
                              className="font-medium text-text-primary hover:underline block truncate max-w-[280px]"
                            >
                              {item.title}
                            </Link>
                            <p className="text-[11px] font-mono text-text-muted truncate max-w-[280px]">
                              /{item.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => handleSingleToggle(item)}
                          title="Toggle storefront visibility"
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium cursor-pointer"
                          style={{
                            backgroundColor: item.is_active
                              ? "var(--polaris-green-bg)"
                              : "var(--bg-surface-elevated)",
                            color: item.is_active
                              ? "var(--polaris-green-text)"
                              : "var(--text-secondary)",
                          }}
                        >
                          {item.is_active ? (
                            <Eye className="h-3 w-3" />
                          ) : (
                            <EyeOff className="h-3 w-3" />
                          )}
                          <span>{item.is_active ? "Active" : "Draft"}</span>
                        </button>
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded-md border border-[var(--border-subtle)] bg-surface-elevated px-2 py-0.5 text-[11px] capitalize text-text-secondary">
                          {item.item_type}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        {item.archive ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-accent-warm">
                            <FileArchive className="h-3.5 w-3.5" />
                            <span className="truncate max-w-[140px]">
                              {item.archive.file_name}
                            </span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-text-muted">
                            No zip linked
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 font-mono font-medium">
                        {item.is_free ? (
                          <span className="text-accent-warm">FREE</span>
                        ) : (
                          <span>
                            ${item.price_usd} · ₹{item.price_inr}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/catalog/edit?id=${encodeURIComponent(
                            item.id
                          )}`}
                          className="polaris-btn-secondary inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-medium"
                        >
                          <Edit3 className="h-3 w-3" />
                          <span>Edit</span>
                        </Link>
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
