/**
 * ============================================================================
 * FILE: admin-portal/src/app/catalog/edit/page.tsx
 * PURPOSE: Shopify Polaris 2-Column Product & Bundle Editor — supports
 *          creating new SKUs or editing existing products/bundles, managing
 *          gallery media, selecting bundle child items, pricing, and uploading
 *          private `.zip` archives directly to Cloudflare R2 / Supabase Storage.
 * ============================================================================
 */
"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  FileArchive,
  ImagePlus,
  Loader2,
  Layers,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAdminAuth } from "@/context/AdminAuthContext";
import {
  fetchAdminCatalog,
  uploadPrivateArchiveFile,
  upsertAdminCatalogItem,
  type AdminCatalogItem,
} from "@/services/adminService";

const CATEGORY_OPTIONS = [
  { value: "digital-avatars", label: "Digital Avatars" },
  { value: "graphics-kits", label: "Graphics Kits" },
  { value: "ui-templates", label: "UI Templates" },
  { value: "ai-systems", label: "AI & Prompts" },
] as const;

interface EditorForm {
  id: string;
  itemType: "product" | "bundle";
  slug: string;
  title: string;
  category:
    | "digital-avatars"
    | "graphics-kits"
    | "ui-templates"
    | "ai-systems";
  badge: string;
  tagline: string;
  priceUsd: string;
  priceInr: string;
  commercialMultiplier: string;
  fileCountAndSize: string;
  thumbnailUrl: string;
  galleryUrls: string[];
  summaryLines: string;
  whatsIncludedLines: string;
  includedItemIds: string[];
  isFree: boolean;
  isFeatured: boolean;
  isBestseller: boolean;
  isActive: boolean;
}

const EMPTY_FORM: EditorForm = {
  id: "",
  itemType: "product",
  slug: "",
  title: "",
  category: "digital-avatars",
  badge: "New Drop",
  tagline: "",
  priceUsd: "29",
  priceInr: "2499",
  commercialMultiplier: "1.8",
  fileCountAndSize: "24 Files · 450 MB",
  thumbnailUrl: "/images/hero/featured-drop.svg",
  galleryUrls: [],
  summaryLines: "",
  whatsIncludedLines: "",
  includedItemIds: [],
  isFree: false,
  isFeatured: false,
  isBestseller: false,
  isActive: true,
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function CatalogEditorContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { isAdmin } = useAdminAuth();

  const targetId = searchParams.get("id") ?? "new";
  const isNew = targetId === "new";

  const [allItems, setAllItems] = useState<AdminCatalogItem[]>([]);
  const [form, setForm] = useState<EditorForm>(EMPTY_FORM);
  const [existingArchiveName, setExistingArchiveName] = useState<string | null>(
    null
  );
  const [newGalleryUrl, setNewGalleryUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingZip, setUploadingZip] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    fetchAdminCatalog()
      .then((res) => {
        if (!active) return;
        setAllItems(res.items);
        if (!isNew) {
          const found = res.items.find((i) => i.id === targetId);
          if (found) {
            const cat =
              found.category === "graphics-kits" ||
              found.category === "ui-templates" ||
              found.category === "ai-systems"
                ? found.category
                : "digital-avatars";
            const rawIncluded = Array.isArray(found.bundle_meta?.includedItemIds)
              ? found.bundle_meta.includedItemIds.map(String)
              : [];
            setForm({
              id: found.id,
              itemType: found.item_type,
              slug: found.slug,
              title: found.title,
              category: cat,
              badge: found.badge || "",
              tagline: found.tagline || "",
              priceUsd: String(found.price_usd),
              priceInr: String(found.price_inr),
              commercialMultiplier: String(found.commercial_multiplier ?? 1.8),
              fileCountAndSize: found.file_count_and_size || "",
              thumbnailUrl:
                found.preview_media?.thumbnailUrl ||
                "/images/hero/featured-drop.svg",
              galleryUrls: Array.isArray(found.preview_media?.galleryUrls)
                ? found.preview_media.galleryUrls.map(String)
                : [],
              summaryLines: Array.isArray(found.summary_30_sec)
                ? found.summary_30_sec.join("\n")
                : "",
              whatsIncludedLines: Array.isArray(found.whats_included)
                ? found.whats_included.join("\n")
                : "",
              includedItemIds: rawIncluded,
              isFree: Boolean(found.is_free),
              isFeatured: Boolean(found.is_featured),
              isBestseller: Boolean(found.is_bestseller),
              isActive: Boolean(found.is_active),
            });
            setExistingArchiveName(found.archive?.file_name ?? null);
          } else {
            setFeedback({
              type: "err",
              text: `Catalog item "${targetId}" not found.`,
            });
          }
        }
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: "err",
            text:
              err instanceof Error ? err.message : "Unable to load product.",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAdmin, isNew, targetId]);

  const productOptions = allItems.filter(
    (item) => item.item_type === "product" && item.id !== form.id
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const cleanSlug = slugify(form.slug || form.title);
      const cleanId =
        form.id.trim() ||
        `${form.itemType === "bundle" ? "bundle" : "prod"}-${cleanSlug}`;

      const summary30Sec = form.summaryLines
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const whatsIncluded = form.whatsIncludedLines
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      await upsertAdminCatalogItem({
        id: cleanId,
        itemType: form.itemType,
        slug: cleanSlug,
        title: form.title.trim(),
        category: form.itemType === "bundle" ? null : form.category,
        badge: form.badge.trim(),
        tagline: form.tagline.trim(),
        priceUsd: form.isFree ? 0 : Number(form.priceUsd) || 0,
        priceInr: form.isFree ? 0 : Number(form.priceInr) || 0,
        commercialMultiplier: Number(form.commercialMultiplier) || 1.8,
        fileCountAndSize: form.fileCountAndSize.trim(),
        isFree: form.isFree,
        isFeatured: form.isFeatured,
        isBestseller: form.isBestseller,
        isActive: form.isActive,
        previewMedia: {
          thumbnailUrl:
            form.thumbnailUrl.trim() || "/images/hero/featured-drop.svg",
          galleryUrls: form.galleryUrls,
        },
        summary30Sec,
        whatsIncluded,
        ...(form.itemType === "bundle"
          ? { bundleMeta: { includedItemIds: form.includedItemIds } }
          : {}),
      });

      setForm((prev) => ({ ...prev, id: cleanId, slug: cleanSlug }));
      setFeedback({
        type: "ok",
        text: `Saved "${form.title.trim()}" (${cleanId}).`,
      });
      if (isNew) {
        router.replace(`/catalog/edit?id=${encodeURIComponent(cleanId)}`);
      }
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to save item.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleUploadZip = async (file: File | undefined) => {
    if (!file || !form.id) return;
    setUploadingZip(true);
    setFeedback(null);
    try {
      const res = await uploadPrivateArchiveFile(form.id, file);
      setExistingArchiveName(file.name);
      setFeedback({
        type: "ok",
        text: `Uploaded private archive to ${res.bucket}: ${res.objectKey}`,
      });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Archive upload failed.",
      });
    } finally {
      setUploadingZip(false);
    }
  };

  const toggleBundleChild = (childId: string) => {
    setForm((prev) => {
      const exists = prev.includedItemIds.includes(childId);
      return {
        ...prev,
        includedItemIds: exists
          ? prev.includedItemIds.filter((id) => id !== childId)
          : [...prev.includedItemIds, childId],
      };
    });
  };

  const addGalleryItem = () => {
    const trimmed = newGalleryUrl.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      galleryUrls: Array.from(new Set([...prev.galleryUrls, trimmed])),
    }));
    setNewGalleryUrl("");
  };

  return (
    <AdminShell
      title={isNew ? "Add product" : form.title || "Edit product"}
      subtitle={
        isNew
          ? "Create a new storefront digital pack or curated bundle."
          : `Editing SKU ${form.id}`
      }
      backHref="/catalog"
      actions={
        <button
          type="submit"
          form="shopify-product-form"
          disabled={saving || loading}
          className="polaris-btn-primary inline-flex h-8 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          <span>{saving ? "Saving..." : "Save product"}</span>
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

      {loading ? (
        <div className="admin-card rounded-xl p-12 text-center text-xs text-text-muted">
          Loading editor...
        </div>
      ) : (
        <form
          id="shopify-product-form"
          onSubmit={handleSave}
          className="grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          {/* Left Column (Primary Content, Media, Zip, Bundle Builder) */}
          <div className="lg:col-span-8 space-y-5">
            {/* Title & Description Card */}
            <section className="admin-card rounded-xl p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-text-primary">
                  Title
                </label>
                <input
                  required
                  type="text"
                  value={form.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug:
                        isNew && !prev.slug
                          ? slugify(nextTitle)
                          : prev.slug,
                    }));
                  }}
                  placeholder="e.g. Aether Cyber VRM Avatar Studio"
                  className="admin-input w-full h-9 rounded-lg px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-text-primary">
                    URL Slug
                  </label>
                  <input
                    required
                    type="text"
                    value={form.slug}
                    onChange={(e) =>
                      setForm({ ...form, slug: slugify(e.target.value) })
                    }
                    placeholder="aether-cyber-vrm-avatar-studio"
                    className="admin-input w-full h-9 rounded-lg px-3 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-text-primary">
                    Internal SKU ID
                  </label>
                  <input
                    type="text"
                    value={form.id}
                    disabled={!isNew}
                    onChange={(e) => setForm({ ...form, id: e.target.value })}
                    placeholder="Auto-generated if left blank"
                    className="admin-input w-full h-9 rounded-lg px-3 text-xs font-mono disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-text-primary">
                  Tagline / Short Description
                </label>
                <textarea
                  rows={2}
                  value={form.tagline}
                  onChange={(e) =>
                    setForm({ ...form, tagline: e.target.value })
                  }
                  placeholder="Clean summary shown on cards and product header..."
                  className="admin-input w-full rounded-lg p-3 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-text-primary">
                    30-Sec Summary Highlights (1 per line)
                  </label>
                  <textarea
                    rows={4}
                    value={form.summaryLines}
                    onChange={(e) =>
                      setForm({ ...form, summaryLines: e.target.value })
                    }
                    placeholder="48 rigged VRM & Blend files&#10;Commercial license ready&#10;OBS / VRChat calibrated"
                    className="admin-input w-full rounded-lg p-2.5 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-text-primary">
                    What&apos;s Included Bullets (1 per line)
                  </label>
                  <textarea
                    rows={4}
                    value={form.whatsIncludedLines}
                    onChange={(e) =>
                      setForm({ ...form, whatsIncludedLines: e.target.value })
                    }
                    placeholder="Source Blender project&#10;4K PBR texture maps&#10;Step-by-step setup guide"
                    className="admin-input w-full rounded-lg p-2.5 text-xs"
                  />
                </div>
              </div>
            </section>

            {/* Media Card */}
            <section className="admin-card rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Media &amp; gallery</h2>
                <span className="text-[11px] text-text-muted">
                  Storefront product preview images
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <div className="h-24 w-24 rounded-xl border border-[var(--border-subtle)] bg-surface-elevated overflow-hidden shrink-0 flex items-center justify-center">
                  {form.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.thumbnailUrl}
                      alt="Primary preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="h-5 w-5 text-text-muted" />
                  )}
                </div>

                <div className="flex-1 w-full space-y-2">
                  <label className="text-xs font-medium text-text-primary block">
                    Primary Thumbnail URL
                  </label>
                  <input
                    type="text"
                    value={form.thumbnailUrl}
                    onChange={(e) =>
                      setForm({ ...form, thumbnailUrl: e.target.value })
                    }
                    placeholder="/images/products/aether.svg or https://..."
                    className="admin-input w-full h-9 rounded-lg px-3 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                <label className="text-xs font-medium text-text-primary block">
                  Additional Gallery Images ({form.galleryUrls.length})
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newGalleryUrl}
                    onChange={(e) => setNewGalleryUrl(e.target.value)}
                    placeholder="Add extra screenshot URL..."
                    className="admin-input flex-1 h-8 rounded-lg px-3 text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={addGalleryItem}
                    className="polaris-btn-secondary h-8 rounded-lg px-3 text-xs font-medium cursor-pointer"
                  >
                    Add image
                  </button>
                </div>

                {form.galleryUrls.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {form.galleryUrls.map((url) => (
                      <div
                        key={url}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-surface-elevated px-3 py-1.5 text-xs"
                      >
                        <span className="font-mono truncate">{url}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              galleryUrls: prev.galleryUrls.filter(
                                (u) => u !== url
                              ),
                            }))
                          }
                          aria-label="Remove gallery URL"
                          className="text-text-muted hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Digital Release File (.zip) */}
            <section className="admin-card rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">
                  Digital release archive (.zip)
                </h2>
                <span className="text-[11px] font-mono text-text-muted">
                  Private bucket delivery
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-text-primary">
                  Display File Count &amp; Size Label
                </label>
                <input
                  type="text"
                  value={form.fileCountAndSize}
                  onChange={(e) =>
                    setForm({ ...form, fileCountAndSize: e.target.value })
                  }
                  placeholder="48 Files · 1.24 GB"
                  className="admin-input w-full h-9 rounded-lg px-3 text-xs"
                />
              </div>

              {!form.id || isNew ? (
                <div className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-surface-elevated p-4 text-xs text-text-secondary">
                  Save this product first to generate its SKU ID, then upload its
                  protected <code className="font-mono">.zip</code> release
                  archive directly to private storage.
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-[var(--border-strong)] bg-surface-elevated p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-medium text-text-primary inline-flex items-center gap-1.5">
                      <FileArchive className="h-4 w-4 text-accent-warm shrink-0" />
                      <span className="truncate">
                        {existingArchiveName
                          ? `Current release: ${existingArchiveName}`
                          : "No .zip archive uploaded yet"}
                      </span>
                    </p>
                    <p className="text-[11px] text-text-muted">
                      Buyers receive a 5-minute signed download URL after order
                      unlock.
                    </p>
                  </div>

                  <label className="polaris-btn-secondary inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium cursor-pointer">
                    {uploadingZip ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {uploadingZip
                        ? "Uploading..."
                        : existingArchiveName
                          ? "Replace .zip"
                          : "Upload .zip"}
                    </span>
                    <input
                      type="file"
                      accept=".zip,application/zip"
                      disabled={uploadingZip}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        void handleUploadZip(file);
                      }}
                    />
                  </label>
                </div>
              )}
            </section>

            {/* Bundle Builder Card */}
            {form.itemType === "bundle" && (
              <section className="admin-card rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold inline-flex items-center gap-2">
                    <Layers className="h-4 w-4 text-accent-warm" />
                    <span>Bundle included products</span>
                  </h2>
                  <span className="text-xs font-mono text-text-secondary">
                    {form.includedItemIds.length} selected
                  </span>
                </div>
                <p className="text-xs text-text-secondary">
                  Pick the individual storefront products included inside this
                  curated bundle.
                </p>

                <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {productOptions.map((prod) => {
                    const checked = form.includedItemIds.includes(prod.id);
                    return (
                      <label
                        key={prod.id}
                        className={`rounded-lg border px-3 py-2 text-xs flex items-center gap-2.5 cursor-pointer transition ${
                          checked
                            ? "border-emerald-600 bg-emerald-500/10"
                            : "border-[var(--border-subtle)] bg-surface-elevated/60"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleBundleChild(prod.id)}
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-text-primary truncate">
                            {prod.title}
                          </p>
                          <p className="text-[10px] font-mono text-text-muted">
                            ${prod.price_usd} · {prod.id}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar Column (Status, Pricing, Organization) */}
          <div className="lg:col-span-4 space-y-5">
            {/* Status Card */}
            <section className="admin-card rounded-xl p-5 space-y-3.5">
              <h2 className="text-sm font-semibold">Status</h2>
              <select
                value={form.isActive ? "active" : "draft"}
                onChange={(e) =>
                  setForm({ ...form, isActive: e.target.value === "active" })
                }
                className="admin-input w-full h-9 rounded-lg px-3 text-xs font-medium"
              >
                <option value="active">Active (Visible on Storefront)</option>
                <option value="draft">Draft (Hidden from Storefront)</option>
              </select>

              <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)] text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) =>
                      setForm({ ...form, isFeatured: e.target.checked })
                    }
                  />
                  <span>Featured on homepage</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isBestseller}
                    onChange={(e) =>
                      setForm({ ...form, isBestseller: e.target.checked })
                    }
                  />
                  <span>Highlight in Bestsellers</span>
                </label>
              </div>
            </section>

            {/* Pricing Card */}
            <section className="admin-card rounded-xl p-5 space-y-3.5">
              <h2 className="text-sm font-semibold">Pricing</h2>

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFree}
                  onChange={(e) =>
                    setForm({ ...form, isFree: e.target.checked })
                  }
                />
                <span>Free starter pack ($0 checkout)</span>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-text-secondary">
                    Price (USD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    disabled={form.isFree}
                    value={form.isFree ? "0" : form.priceUsd}
                    onChange={(e) =>
                      setForm({ ...form, priceUsd: e.target.value })
                    }
                    className="admin-input w-full h-9 rounded-lg px-3 text-xs font-mono disabled:opacity-50"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-text-secondary">
                    Price (INR ₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    disabled={form.isFree}
                    value={form.isFree ? "0" : form.priceInr}
                    onChange={(e) =>
                      setForm({ ...form, priceInr: e.target.value })
                    }
                    className="admin-input w-full h-9 rounded-lg px-3 text-xs font-mono disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-text-secondary">
                  Commercial License Multiplier
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  step="0.1"
                  value={form.commercialMultiplier}
                  onChange={(e) =>
                    setForm({ ...form, commercialMultiplier: e.target.value })
                  }
                  className="admin-input w-full h-9 rounded-lg px-3 text-xs font-mono"
                />
              </div>
            </section>

            {/* Organization Card */}
            <section className="admin-card rounded-xl p-5 space-y-3.5">
              <h2 className="text-sm font-semibold">Product organization</h2>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-text-secondary">
                  Item Type
                </label>
                <select
                  value={form.itemType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      itemType: e.target.value as "product" | "bundle",
                    })
                  }
                  className="admin-input w-full h-9 rounded-lg px-3 text-xs"
                >
                  <option value="product">Single Product</option>
                  <option value="bundle">Curated Bundle</option>
                </select>
              </div>

              {form.itemType === "product" && (
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-text-secondary">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        category: e.target.value as EditorForm["category"],
                      })
                    }
                    className="admin-input w-full h-9 rounded-lg px-3 text-xs"
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-text-secondary">
                  Storefront Tag / Badge
                </label>
                <input
                  type="text"
                  value={form.badge}
                  onChange={(e) => setForm({ ...form, badge: e.target.value })}
                  placeholder="New Drop, Best Seller, Save 42%"
                  className="admin-input w-full h-9 rounded-lg px-3 text-xs"
                />
              </div>
            </section>
          </div>
        </form>
      )}
    </AdminShell>
  );
}

export default function AdminCatalogEditPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-canvas text-xs text-text-muted font-mono">
          Loading product editor...
        </div>
      }
    >
      <CatalogEditorContent />
    </Suspense>
  );
}
