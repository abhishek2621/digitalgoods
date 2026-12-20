/**
 * ============================================================================
 * FILE: admin-portal/src/components/AdminShell.tsx
 * PURPOSE: Shopify Polaris-inspired Admin Shell — fixed `#1A1A1A` topbar with
 *          live `Cmd+K` global command search, grouped `#EBEBEB` navigation
 *          rail, light/dark toggle, and strict `role === "admin"` access gate.
 * ============================================================================
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  ExternalLink,
  Home,
  Inbox,
  Lock,
  LogOut,
  Mail,
  Menu,
  Moon,
  Package,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  Tag,
  Users,
  X,
} from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import {
  fetchAdminCatalog,
  fetchAdminCustomers,
  fetchAdminOrders,
} from "@/services/adminService";

const PRIMARY_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/orders", label: "Orders", icon: Inbox },
  { href: "/catalog", label: "Products", icon: Package },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/promos", label: "Discounts", icon: Tag },
  { href: "/subscribers", label: "Marketing & Audits", icon: Mail },
];

const STOREFRONT_URL =
  process.env.NEXT_PUBLIC_STOREFRONT_URL || "http://localhost:3000";

interface CommandResult {
  id: string;
  group: "Page" | "Product" | "Order" | "Customer";
  title: string;
  subtitle: string;
  href: string;
}

export function AdminShell({
  title,
  subtitle,
  backHref,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAdmin, isLoading, backendReachable, logout } = useAdminAuth();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [indexedItems, setIndexedItems] = useState<CommandResult[]>([]);
  const [indexing, setIndexing] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const openCommandPalette = () => {
    setCmdOpen(true);
    setCmdQuery("");
    if (indexedItems.length === 0 && !indexing && isAdmin) {
      setIndexing(true);
      Promise.allSettled([
        fetchAdminCatalog(),
        fetchAdminOrders("", "all"),
        fetchAdminCustomers("", "all"),
      ])
        .then(([catRes, ordRes, custRes]) => {
          const collected: CommandResult[] = [];
          if (catRes.status === "fulfilled") {
            for (const item of catRes.value.items.slice(0, 30)) {
              collected.push({
                id: `cat-${item.id}`,
                group: "Product",
                title: item.title,
                subtitle: `${item.item_type.toUpperCase()} · $${item.price_usd} · ${
                  item.is_active ? "Active" : "Draft"
                }`,
                href: `/catalog/edit?id=${encodeURIComponent(item.id)}`,
              });
            }
          }
          if (ordRes.status === "fulfilled") {
            for (const ord of ordRes.value.orders.slice(0, 25)) {
              collected.push({
                id: `ord-${ord.id}`,
                group: "Order",
                title: `${ord.order_code} · ${ord.buyer_email}`,
                subtitle: `${ord.currency} ${ord.total_amount} · ${ord.status.toUpperCase()}`,
                href: `/orders?q=${encodeURIComponent(ord.order_code)}`,
              });
            }
          }
          if (custRes.status === "fulfilled") {
            for (const cust of custRes.value.customers.slice(0, 25)) {
              collected.push({
                id: `cust-${cust.id}`,
                group: "Customer",
                title: cust.full_name || cust.email || cust.phone_e164 || cust.id,
                subtitle: `${cust.email ?? cust.phone_e164 ?? "No contact"} · ${cust.ordersCount} orders`,
                href: `/customers?q=${encodeURIComponent(
                  cust.email ?? cust.phone_e164 ?? cust.full_name ?? ""
                )}`,
              });
            }
          }
          setIndexedItems(collected);
        })
        .finally(() => setIndexing(false));
    }
  };

  const filteredCommands = useMemo(() => {
    const pageResults: CommandResult[] = [
      ...PRIMARY_NAV.map((n) => ({
        id: `nav-${n.href}`,
        group: "Page" as const,
        title: n.label,
        subtitle: `Go to ${n.label}`,
        href: n.href,
      })),
      {
        id: "nav-add-product",
        group: "Page",
        title: "Add New Product or Bundle",
        subtitle: "Open 2-column Shopify product editor",
        href: "/catalog/edit?id=new",
      },
      {
        id: "nav-settings",
        group: "Page",
        title: "Store Settings & Health",
        subtitle: "Integrations, Razorpay, R2 storage, admin operators",
        href: "/settings",
      },
    ];

    const all = [...pageResults, ...indexedItems];
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return all.slice(0, 10);
    return all
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [cmdQuery, indexedItems]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas text-xs text-text-secondary font-mono">
        Verifying operator session...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-canvas">
        <div className="admin-card w-full max-w-md rounded-2xl p-7 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface-elevated text-accent-warm">
            {user && !isAdmin ? (
              <ShieldAlert className="h-5 w-5 text-rose-500" />
            ) : (
              <Lock className="h-5 w-5" />
            )}
          </div>

          <div className="space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-widest text-text-muted">
              DIGITALGOODS ADMIN PORTAL
            </p>
            <h1 className="text-xl font-semibold text-text-primary">
              {user && !isAdmin
                ? "Admin Role Required"
                : "Sign in to DigitalGoods Admin"}
            </h1>
            <p className="text-xs text-text-secondary leading-relaxed">
              {!backendReachable
                ? "Backend API server is offline on port 4000. Start `backend/` (`npm run dev`) first."
                : user && !isAdmin
                  ? `Signed in as ${user.email ?? user.phone} (buyer role). Promote this user to 'admin' in Supabase profiles table to grant access.`
                  : "Only verified admin operators can manage products, private .zip releases, customers, orders, or discounts."}
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            {!user ? (
              <Link
                href="/login"
                className="polaris-btn-primary inline-flex h-10 items-center justify-center rounded-lg px-5 text-xs font-semibold"
              >
                Open Admin Sign In
              </Link>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push("/login");
                }}
                className="polaris-btn-secondary inline-flex h-10 items-center justify-center gap-2 rounded-lg px-5 text-xs font-medium cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out &amp; Switch Account</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <div className="flex-1 flex flex-col justify-between py-3 px-2.5">
      <nav className="space-y-0.5">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
                active
                  ? "bg-[var(--bg-sidebar-active)] text-text-primary font-semibold shadow-xs"
                  : "text-text-secondary hover:bg-[var(--bg-sidebar-hover)] hover:text-text-primary font-medium"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? "text-text-primary" : "text-text-muted"
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
        {user.providers.includes("temp-dev") && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[10px] font-mono text-amber-700 dark:text-amber-300">
            TEMP DEV ADMIN (Remove after Supabase keys)
          </div>
        )}

        <Link
          href="/settings"
          onClick={onNavigate}
          className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
            pathname.startsWith("/settings")
              ? "bg-[var(--bg-sidebar-active)] text-text-primary font-semibold shadow-xs"
              : "text-text-secondary hover:bg-[var(--bg-sidebar-hover)] hover:text-text-primary font-medium"
          }`}
        >
          <Settings className="h-4 w-4 shrink-0 text-text-muted" />
          <span>Settings</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-text-primary">
      {/* Shopify Fixed Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-[var(--bg-topbar)] text-white px-3 sm:px-4 flex items-center justify-between gap-3 border-b border-black/30">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation"
            className="lg:hidden rounded-lg p-1.5 text-zinc-300 hover:bg-white/10 cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/" className="flex items-center gap-2 shrink-0">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500 text-[11px] font-bold text-zinc-950 font-mono">
              DG
            </span>
            <span className="text-sm font-semibold tracking-tight hidden sm:inline">
              DigitalGoods
            </span>
            <span className="rounded bg-white/12 px-1.5 py-0.5 text-[10px] font-mono text-zinc-300">
              Admin
            </span>
          </Link>
        </div>

        {/* Center Command Search Trigger */}
        <button
          type="button"
          onClick={openCommandPalette}
          className="flex-1 max-w-md h-8 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 px-3 flex items-center justify-between gap-2 text-xs text-zinc-300 transition cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <Search className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
            <span className="truncate">
              Search products, orders #KV, customers...
            </span>
          </span>
          <kbd className="hidden sm:inline-flex items-center rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-mono text-zinc-300">
            ⌘K
          </kbd>
        </button>

        {/* Right Storefront & Operator Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={STOREFRONT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/15 px-2.5 text-xs font-medium text-zinc-200"
          >
            <span>View store</span>
            <ExternalLink className="h-3 w-3" />
          </a>

          <button
            type="button"
            onClick={() =>
              setTheme((prev) => (prev === "light" ? "dark" : "light"))
            }
            aria-label="Toggle admin theme"
            title={
              theme === "light" ? "Switch to dark mode" : "Switch to light mode"
            }
            className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/15 flex items-center justify-center text-zinc-200 cursor-pointer"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>

          <div className="hidden sm:flex items-center gap-2 rounded-lg bg-white/8 px-2.5 py-1 border border-white/10">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-emerald-500/25 text-[10px] font-semibold text-emerald-300">
              {(user.fullName || "A").charAt(0).toUpperCase()}
            </span>
            <span className="text-xs font-medium text-zinc-200 max-w-[110px] truncate">
              {user.fullName || "Operator"}
            </span>
          </div>

          <button
            type="button"
            onClick={logout}
            title="Sign Out"
            aria-label="Sign Out"
            className="h-8 w-8 rounded-lg bg-white/10 hover:bg-rose-500/25 flex items-center justify-center text-zinc-300 hover:text-rose-200 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Workspace Body: Left Rail + Main Canvas */}
      <div className="flex-1 flex min-h-0">
        <aside className="hidden lg:flex w-60 shrink-0 flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] sticky top-14 h-[calc(100vh-3.5rem)]">
          {renderSidebarLinks()}
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7">
          <div className="max-w-[1220px] mx-auto space-y-5">
            {/* Shopify Page Title Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                {backHref && (
                  <Link
                    href={backHref}
                    aria-label="Go back"
                    className="polaris-btn-secondary mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                )}
                <div className="min-w-0">
                  <h1 className="text-xl font-semibold tracking-tight text-text-primary truncate">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="text-xs text-text-secondary mt-0.5">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>

              {actions && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {actions}
                </div>
              )}
            </div>

            {children}
          </div>
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-64 h-full bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between bg-[var(--bg-topbar)] text-white">
              <span className="text-sm font-semibold">DigitalGoods Admin</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="p-1 text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderSidebarLinks(() => setMobileNavOpen(false))}
          </aside>
        </div>
      )}

      {/* Shopify Cmd+K Command Palette */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <div
            onClick={() => setCmdOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />
          <div className="admin-card relative z-10 w-full max-w-xl rounded-xl overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
              <Search className="h-4 w-4 text-text-muted" />
              <input
                autoFocus
                type="text"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Search pages, products, order codes (#KV-...), or customers..."
                className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="rounded px-1.5 py-0.5 text-[11px] font-mono text-text-muted hover:bg-surface-elevated cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]">
              {indexing && (
                <p className="px-4 py-3 text-xs text-text-muted">
                  Indexing live catalog, orders, and customers...
                </p>
              )}
              {filteredCommands.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-text-muted">
                  No matching pages, products, orders, or customers found.
                </p>
              ) : (
                filteredCommands.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => {
                      setCmdOpen(false);
                      router.push(res.href);
                    }}
                    className="w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 hover:bg-surface-elevated transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-text-primary truncate">
                        {res.title}
                      </p>
                      <p className="text-[11px] text-text-secondary truncate">
                        {res.subtitle}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md border border-[var(--border-subtle)] bg-surface-elevated px-2 py-0.5 text-[10px] font-mono text-text-muted">
                      {res.group}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
