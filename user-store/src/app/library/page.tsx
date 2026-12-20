/**
 * ============================================================================
 * FILE: src/app/library/page.tsx
 * PURPOSE: Buyer vault (`/library`) displaying unlocked digital purchases,
 *          commercial license keys, simulated signed download tokens, and saved wishlist tabs.
 *
 * MODIFY THIS FILE WHEN:
 * - Customizing library segmented tab labels, empty-state copy, or download card layout
 * - Replacing simulated signed download token UI with real file download triggers
 *
 * DO NOT MODIFY HERE FOR:
 * - Signed URL generation or expiration settings — edit src/services/downloadService.ts
 * - Persisted purchases/wishlist state or download counter caps — edit src/context/LibraryContext.tsx
 * ============================================================================
 */
"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Heart,
  KeyRound,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { AuthRequiredState } from "@/components/auth/AuthRequiredState";
import { EditorialFooter } from "@/components/layout/EditorialFooter";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { BundleShowcaseCard } from "@/components/storefront/BundleShowcaseCard";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { ProductCard } from "@/components/storefront/ProductCard";
import { LibraryPageSkeleton } from "@/components/ui/PageSkeletons";
import { useAuth } from "@/context/AuthContext";
import { useLibrary } from "@/context/LibraryContext";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/cn";
import { getAllBundles, getAllProducts } from "@/services/catalogService";
import {
  requestSignedDownloadUrl,
  type SignedDownloadResult,
} from "@/services/downloadService";

type LibraryTab = "downloads" | "wishlist";

function triggerArchiveDownload(signedUrl: string, fileName: string) {
  const anchor = document.createElement("a");
  anchor.href = signedUrl;
  anchor.download = fileName;
  anchor.rel = "noopener noreferrer";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function LibraryContent() {
  const searchParams = useSearchParams();
  const justUnlocked = searchParams.get("unlocked") === "1";
  const unlockedOrderCode = searchParams.get("order");

  const { user, isLoading: isAuthLoading } = useAuth();
  const {
    purchases,
    wishlistIds,
    isSyncingLicenses,
    syncBackendLicenses,
    incrementDownloadCount,
  } = useLibrary();
  const { showToast } = useToast();
  // [CONFIG]: Default active tab when visiting /library ("downloads" or "wishlist")
  const [activeTab, setActiveTab] = useState<LibraryTab>("downloads");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [activeToken, setActiveToken] = useState<{
    licenseKey: string;
    info: SignedDownloadResult;
  } | null>(null);
  const autoDownloadTriggeredRef = useRef<string | null>(null);

  const savedProducts = getAllProducts().filter((p) =>
    wishlistIds.includes(p.id)
  );
  const savedBundles = getAllBundles().filter((b) =>
    wishlistIds.includes(b.id)
  );
  const totalSavedCount = savedProducts.length + savedBundles.length;

  const handleCopyKey = async (key: string) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopiedKey(key);
      showToast("License key copied");
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  // [CONFIG]: Requests a 5-minute signed archive URL from backend private storage & tracks quota
  const handleDownload = useCallback(
    async (slug: string, licenseKey: string) => {
      setDownloadingKey(licenseKey);
      try {
        const token = await requestSignedDownloadUrl(slug, licenseKey);
        incrementDownloadCount(licenseKey, token.downloadsUsed);
        setActiveToken({ licenseKey, info: token });
        if (!token.isPreviewFallback && token.signedUrl.startsWith("http")) {
          triggerArchiveDownload(token.signedUrl, token.fileName);
          showToast("5-minute secure download started");
        } else {
          showToast(
            "Download ready (preview mode — configure private storage in backend/.env for real .zip)"
          );
        }
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Download authorization failed.",
          "info"
        );
      } finally {
        setDownloadingKey(null);
      }
    },
    [incrementDownloadCount, showToast]
  );

  // Sync verified DB licenses on page visit when unlocked param is present
  useEffect(() => {
    if (!user || !justUnlocked) return;
    void syncBackendLicenses();
  }, [user, justUnlocked, syncBackendLicenses]);

  // [CONFIG]: Automatically trigger archive download once right after payment verification / unlock
  useEffect(() => {
    if (!justUnlocked || !user || purchases.length === 0) return;

    const target = unlockedOrderCode
      ? purchases.find((p) => p.orderId === unlockedOrderCode) ?? purchases[0]
      : purchases[0];

    if (!target || target.downloadsUsed >= target.maxDownloads) return;

    const triggerId = `${target.orderId}:${target.licenseKey}`;
    if (autoDownloadTriggeredRef.current === triggerId) return;
    autoDownloadTriggeredRef.current = triggerId;

    let active = true;
    requestSignedDownloadUrl(target.slug, target.licenseKey)
      .then((token) => {
        if (!active) return;
        incrementDownloadCount(target.licenseKey, token.downloadsUsed);
        setActiveToken({ licenseKey: target.licenseKey, info: token });
        if (!token.isPreviewFallback && token.signedUrl.startsWith("http")) {
          triggerArchiveDownload(token.signedUrl, token.fileName);
          showToast("Download started automatically!");
        }
      })
      .catch(() => {
        // Silent fallback — buyer can click manual Download Secure Zip button anytime
      });

    return () => {
      active = false;
    };
  }, [
    justUnlocked,
    unlockedOrderCode,
    user,
    purchases,
    incrementDownloadCount,
    showToast,
  ]);

  if (!user) {
    return (
      <AuthRequiredState
        isLoading={isAuthLoading}
        title="Sign in to open your downloads"
        description="Access unlocked digital products, commercial license keys, and 5-minute private download links inside your account."
      />
    );
  }

  return (
    <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 pt-8 sm:pt-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
            ACCOUNT DOWNLOADS
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-text-primary">
            My Downloads &amp; Licenses
          </h1>
          <p className="text-sm text-text-secondary max-w-xl">
            Access your unlocked digital archives, verified commercial license
            keys, and saved wishlist items from your account.
          </p>
        </div>

        {/* [CONFIG]: Segmented tab labels for Downloads & Wishlist views */}
        {/* iOS-Style Segmented Control */}
        <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-surface p-1 self-start">
          <button
            type="button"
            onClick={() => setActiveTab("downloads")}
            className={cn(
              "apple-press rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer",
              activeTab === "downloads"
                ? "bg-[var(--bg-pill-active)] text-[var(--text-inverse)] shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            Downloads ({purchases.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("wishlist")}
            className={cn(
              "apple-press rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer",
              activeTab === "wishlist"
                ? "bg-[var(--bg-pill-active)] text-[var(--text-inverse)] shadow-sm"
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            Wishlist ({totalSavedCount})
          </button>
        </div>
      </div>

      {activeTab === "downloads" ? (
        <>
          {justUnlocked && (
            <div className="editorial-card rounded-2xl border-[var(--accent-verified)]/40 bg-[var(--accent-verified)]/10 p-4 flex items-center gap-3 text-sm text-text-primary">
              <CheckCircle2 className="h-5 w-5 text-[var(--accent-verified)] shrink-0" />
              <p>
                Payment verified &amp; license unlocked! Your secure download
                starts automatically — you can also re-download anytime below.
              </p>
            </div>
          )}

          {isSyncingLicenses && purchases.length === 0 && (
            <div className="inline-flex items-center gap-2 text-xs text-text-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-warm" />
              <span>Syncing verified licenses from database...</span>
            </div>
          )}

          {activeToken && (
            <div className="editorial-card rounded-2xl p-5 space-y-2 border-accent-warm/40">
              <div className="flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-2 text-xs font-semibold text-accent-warm">
                  <ShieldCheck className="h-4 w-4" />
                  {activeToken.info.isPreviewFallback
                    ? "Signed Download Link Ready (Local Preview Mode)"
                    : "5-Minute Private Signed Download Ready"}
                </p>
                <span className="font-mono text-[11px] text-text-muted">
                  Expires in {Math.round(activeToken.info.expiresInSeconds / 60)}m (
                  {activeToken.info.expiresInSeconds}s)
                </span>
              </div>
              <p className="text-xs text-text-secondary">
                Package ready:{" "}
                <code className="rounded bg-surface-elevated px-2 py-0.5 font-mono text-text-primary">
                  {activeToken.info.fileName}
                </code>{" "}
                for license{" "}
                <code className="font-mono text-text-primary">
                  {activeToken.licenseKey}
                </code>
                .
                {!activeToken.info.isPreviewFallback &&
                  activeToken.info.signedUrl.startsWith("http") && (
                    <>
                      {" "}
                      <a
                        href={activeToken.info.signedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-accent-warm underline"
                      >
                        Click here if download didn&apos;t start
                      </a>
                    </>
                  )}
              </p>
            </div>
          )}

          {purchases.length === 0 ? (
            <div className="editorial-card rounded-2xl p-10 text-center space-y-4">
              <p className="text-base font-medium text-text-primary">
                No unlocked assets in your library yet.
              </p>
              <p className="text-xs text-text-muted max-w-md mx-auto">
                Try grabbing our free{" "}
                <Link
                  href="/products/minimalist-creator-avatar-starter"
                  className="underline text-text-primary"
                >
                  Minimalist Creator Avatar Starter
                </Link>{" "}
                or complete a simulated checkout to test secure key generation.
              </p>
              <Link
                href="/"
                className="apple-press inline-flex items-center rounded-full bg-[var(--bg-pill-active)] px-5 py-2.5 text-xs font-semibold text-[var(--text-inverse)]"
              >
                Browse Digital Store
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {purchases.map((item) => (
                <article
                  key={`${item.orderId}-${item.licenseKey}`}
                  className="editorial-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[var(--bg-pill)] px-2.5 py-0.5 font-mono text-[10px] uppercase text-text-primary">
                        {item.licenseTier}
                      </span>
                      <span className="font-mono text-[11px] text-text-muted">
                        {item.orderId}
                      </span>
                    </div>

                    <Link
                      href={
                        item.itemType === "bundle"
                          ? `/bundles/${item.slug}`
                          : `/products/${item.slug}`
                      }
                      className="block text-base font-semibold text-text-primary hover:underline truncate"
                    >
                      {item.title}
                    </Link>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <KeyRound className="h-3.5 w-3.5 text-accent-warm" />
                        {item.licenseKey}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyKey(item.licenseKey)}
                        className="apple-press inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-[11px] hover:border-[var(--border-hover)] cursor-pointer"
                      >
                        {copiedKey === item.licenseKey ? (
                          <>
                            <Check className="h-3 w-3 text-[var(--accent-verified)]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy Key
                          </>
                        )}
                      </button>
                      {/* [CONFIG]: Enforces per-license download cap (maxDownloads set at purchase time) */}
                      <span className="text-text-muted font-mono">
                        Downloads: {item.downloadsUsed}/{item.maxDownloads}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={
                      item.downloadsUsed >= item.maxDownloads ||
                      downloadingKey === item.licenseKey
                    }
                    onClick={() => handleDownload(item.slug, item.licenseKey)}
                    className="apple-press inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 py-2.5 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 disabled:opacity-40 cursor-pointer"
                  >
                    {downloadingKey === item.licenseKey ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Generating Link...</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5" />
                        <span>
                          {item.downloadsUsed > 0
                            ? "Download Again (.zip)"
                            : "Download Secure Zip"}
                        </span>
                      </>
                    )}
                  </button>
                </article>
              ))}
            </div>
          )}
        </>
      ) : totalSavedCount === 0 ? (
        <div className="editorial-card rounded-2xl p-10 text-center space-y-4">
          <Heart className="mx-auto h-6 w-6 text-text-muted" />
          <p className="text-base font-medium text-text-primary">
            Your wishlist is empty.
          </p>
          <Link
            href="/"
            className="apple-press inline-flex items-center rounded-full bg-[var(--bg-pill-active)] px-5 py-2.5 text-xs font-semibold text-[var(--text-inverse)]"
          >
            Explore Assets
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {savedBundles.length > 0 && (
            <div className="space-y-4">
              {savedBundles.map((bundle) => (
                <BundleShowcaseCard key={bundle.id} bundle={bundle} />
              ))}
            </div>
          )}
          {savedProducts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {savedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
}

export default function LibraryPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreNavbar />
      <Suspense fallback={<LibraryPageSkeleton withNavbar={false} />}>
        <LibraryContent />
      </Suspense>
      <EditorialFooter />
      <CartDrawer />
    </div>
  );
}
