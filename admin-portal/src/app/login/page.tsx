/**
 * ============================================================================
 * FILE: admin-portal/src/app/login/page.tsx
 * PURPOSE: Isolated operator sign-in screen supporting Phone OTP and Email Magic
 *          Link directly against `/api/auth/*` on localhost:3001.
 * ============================================================================
 */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Smartphone,
} from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import {
  loginTemporaryDevAdmin,
  pollAdminEmailApproval,
  sendAdminEmailMagicLink,
  sendAdminPhoneOtp,
  verifyAdminPhoneOtp,
} from "@/services/adminService";

export default function AdminLoginPage() {
  const router = useRouter();
  const {
    user,
    isAdmin,
    setUser,
    authConfigured,
    backendReachable,
    tempDevAdminAvailable,
    logout,
  } = useAdminAuth();

  const [method, setMethod] = useState<"email" | "phone">("email");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [pollExpired, setPollExpired] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!emailSent || pollExpired || user) return;

    let active = true;
    let inFlight = false;

    const timer = window.setInterval(async () => {
      if (!active || inFlight) return;
      inFlight = true;
      try {
        const res = await pollAdminEmailApproval();
        if (!active) return;
        if (res.status === "approved" && res.user) {
          window.clearInterval(timer);
          setUser(res.user);
          router.replace("/");
        } else if (res.status === "expired") {
          window.clearInterval(timer);
          setPollExpired(true);
        }
      } finally {
        inFlight = false;
      }
    }, 2500);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [emailSent, pollExpired, user, router, setUser]);

  const handleTempDevLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await loginTemporaryDevAdmin({
        fullName: "Temporary Admin",
        email: "admin@kromavault.local",
      });
      setUser(res.user);
      router.push("/");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to start temp session."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await sendAdminEmailMagicLink(email.trim());
      setPollExpired(false);
      setEmailSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send magic link.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await sendAdminPhoneOtp(countryCode, phone.trim());
      setChallengeId(res.challengeId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeId) return;
    setError(null);
    setLoading(true);
    try {
      const res = await verifyAdminPhoneOtp({
        challengeId,
        countryCode,
        phone: phone.trim(),
        otp: otp.trim(),
      });
      setUser(res.user);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid OTP code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-canvas">
      <div className="admin-card w-full max-w-md rounded-3xl p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--bg-pill-active)] text-xs font-bold text-[var(--text-inverse)] font-mono">
            DG
          </div>
          <h1 className="text-2xl font-semibold text-text-primary">
            Operator Sign In
          </h1>
          <p className="text-xs text-text-secondary">
            Sign in with your verified DigitalGoods admin account.
          </p>
        </div>

        {!backendReachable && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
            Backend server offline on port 4000. Run{" "}
            <code className="font-mono font-semibold">npm --prefix backend run dev</code>.
          </div>
        )}

        {backendReachable && !authConfigured && tempDevAdminAvailable && !user && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-wider text-amber-800 dark:text-amber-300 font-semibold">
                TEMPORARY DEV LOGIN ACTIVE
              </p>
              <p className="text-xs text-amber-900 dark:text-amber-100/90 leading-relaxed">
                Supabase keys are not configured yet. Enter as Temporary Admin to
                preview the Admin Portal (auto-disables when Supabase keys are added).
              </p>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleTempDevLogin}
              className="polaris-btn-primary inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowRight className="h-3.5 w-3.5" />
              )}
              <span>Enter Portal as Temporary Admin</span>
            </button>
          </div>
        )}

        {user ? (
          <div className="space-y-4 text-center">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-canvas p-4 space-y-1">
              <CheckCircle2 className="mx-auto h-5 w-5 text-[var(--accent-verified)]" />
              <p className="text-sm font-medium">{user.fullName || user.email || user.phone}</p>
              <p className="text-[11px] font-mono text-text-muted">
                Role: {user.role.toUpperCase()}
              </p>
            </div>
            {isAdmin ? (
              <Link
                href="/"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] text-xs font-semibold text-[var(--text-inverse)]"
              >
                <span>Enter Admin Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={logout}
                className="inline-flex h-10 w-full items-center justify-center rounded-full border border-[var(--border-subtle)] text-xs text-rose-300 cursor-pointer"
              >
                Sign Out (Not an Admin Account)
              </button>
            )}
          </div>
        ) : emailSent ? (
          <div className="rounded-2xl border border-[var(--accent-verified)]/30 bg-[var(--accent-verified)]/10 p-5 text-center space-y-3">
            {pollExpired ? (
              <>
                <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                  Approval session expired
                </p>
                <p className="text-xs text-text-secondary">
                  Please send a fresh login link to sign in on this laptop.
                </p>
              </>
            ) : (
              <>
                <CheckCircle2 className="mx-auto h-6 w-6 text-[var(--accent-verified)]" />
                <p className="text-sm font-semibold">Approve from your phone</p>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Verification link sent to <span className="font-mono">{email}</span>.
                  Open the link on your phone to confirm — this laptop will open the
                  Admin Portal automatically.
                </p>
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-canvas px-3 py-1 text-[11px] font-mono text-text-muted">
                  <Loader2 className="h-3 w-3 animate-spin text-[var(--accent-verified)]" />
                  <span>Waiting for confirmation...</span>
                </div>
              </>
            )}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  setEmailSent(false);
                  setPollExpired(false);
                }}
                className="text-xs underline text-text-muted hover:text-text-primary cursor-pointer"
              >
                {pollExpired ? "Send a new link" : "Use another method"}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 rounded-full border border-[var(--border-subtle)] bg-canvas p-1">
              <button
                type="button"
                onClick={() => {
                  setMethod("email");
                  setError(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium cursor-pointer ${
                  method === "email"
                    ? "bg-surface-elevated text-text-primary"
                    : "text-text-muted"
                }`}
              >
                <Mail className="h-3.5 w-3.5" />
                <span>Email Link</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMethod("phone");
                  setError(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium cursor-pointer ${
                  method === "phone"
                    ? "bg-surface-elevated text-text-primary"
                    : "text-text-muted"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Phone OTP</span>
              </button>
            </div>

            {method === "email" ? (
              <form onSubmit={handleSendEmail} className="space-y-3">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@digitalgoods.space"
                  className="admin-input h-11 w-full rounded-xl px-3.5 text-sm"
                />
                {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="polaris-btn-primary inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                  <span>Send Admin Login Link</span>
                </button>
              </form>
            ) : !challengeId ? (
              <form onSubmit={handleSendOtp} className="space-y-3">
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="admin-input h-11 rounded-xl px-2.5 text-xs font-mono"
                  >
                    <option value="+91">+91</option>
                    <option value="+1">+1</option>
                    <option value="+44">+44</option>
                    <option value="+971">+971</option>
                  </select>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="admin-input h-11 flex-1 rounded-xl px-3.5 text-sm font-mono"
                  />
                </div>
                {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="polaris-btn-primary inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Send OTP</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6-digit OTP"
                  className="admin-input h-11 w-full rounded-xl px-3.5 text-center font-mono text-base tracking-widest"
                />
                {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="polaris-btn-primary inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Verify &amp; Enter Portal</span>
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
