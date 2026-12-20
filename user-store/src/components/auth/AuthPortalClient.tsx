/**
 * ============================================================================
 * FILE: src/components/auth/AuthPortalClient.tsx
 * PURPOSE: Unified Sign In & Create Account UI supporting Google OAuth preview,
 *          Phone Number OTP verification (with country dial codes, 6-digit OTP
 *          auto-advance/paste boxes, and resend countdown), and Email Magic Link.
 *          Pure frontend UI ready for Backend Auth API integration.
 *
 * MODIFY THIS FILE WHEN:
 * - Wiring real Google OAuth (`signIn("google")`), Phone OTP APIs, or Magic Link
 * - Adjusting supported country dial codes, OTP length, or resend cooldown seconds
 * - Updating auth copy, segmented tabs, or post-verification CTAs
 *
 * DO NOT MODIFY HERE FOR:
 * - Global brand identity or logo — edit src/config/brand.ts & BrandLogo.tsx
 * - Legal terms/privacy pages — edit src/app/legal/terms & src/app/legal/privacy
 * ============================================================================
 */
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Pencil,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
} from "lucide-react";
import { z } from "zod";
import {
  TurnstileWidget,
  isTurnstileSiteConfigured,
} from "@/components/auth/TurnstileWidget";
import { EditorialFooter } from "@/components/layout/EditorialFooter";
import { StoreNavbar } from "@/components/layout/StoreNavbar";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { BRAND_CONFIG } from "@/config/brand";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { sanitizeNextPath } from "@/lib/authRedirect";
import { cn } from "@/lib/cn";
import {
  AuthApiError,
  getGoogleOAuthStartUrl,
  sendEmailMagicLink,
  sendPhoneOtp,
  verifyPhoneOtp,
} from "@/services/authService";

export type AuthMode = "signin" | "signup";
type AuthMethod = "phone" | "email";
type AuthStep = "form" | "otp" | "done";
type CompletedVia = "google" | "phone" | "email";

// [CONFIG]: Supported country dial codes for Phone Number OTP sign-in/sign-up
const COUNTRY_CODES = [
  { code: "+91", country: "IN", label: "India (+91)" },
  { code: "+1", country: "US", label: "United States (+1)" },
  { code: "+44", country: "UK", label: "United Kingdom (+44)" },
  { code: "+971", country: "AE", label: "UAE (+971)" },
  { code: "+65", country: "SG", label: "Singapore (+65)" },
  { code: "+61", country: "AU", label: "Australia (+61)" },
  { code: "+49", country: "DE", label: "Germany (+49)" },
  { code: "+81", country: "JP", label: "Japan (+81)" },
  { code: "+86", country: "CN", label: "China (+86)" },
] as const;

// [CONFIG]: OTP box count & resend cooldown timer (seconds)
const OTP_LENGTH = 6;
const OTP_RESEND_SECONDS = 30;

// [CONFIG]: Zod validation schemas for Name, Email, and Phone inputs
const NameSchema = z.string().trim().min(2, "Enter your full name");
const EmailSchema = z.string().trim().email("Enter a valid email address");
const PhoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/\D/g, ""))
  .refine(
    (digits) => digits.length >= 7 && digits.length <= 15,
    "Enter a valid phone number (7–15 digits)"
  );

function GoogleColorIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

const OAUTH_ERROR_LABELS: Record<string, string> = {
  auth_not_configured:
    "Supabase Auth keys are not configured in backend/.env yet.",
  oauth_expired: "Your Google sign-in session expired. Please try again.",
  oauth_cancelled: "Google sign-in was cancelled.",
  email_unverified:
    "Google account email must be verified before linking to your vault.",
  oauth_failed: "Unable to complete Google sign-in. Please retry.",
};

interface AuthPortalClientProps {
  initialMode?: AuthMode;
}

export function AuthPortalClient({
  initialMode = "signin",
}: AuthPortalClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, authConfigured, backendReachable, setUser, logout, logoutAll } =
    useAuth();
  const { showToast } = useToast();
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/");

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [method, setMethod] = useState<AuthMethod>("phone");
  const [step, setStep] = useState<AuthStep>("form");
  const [completedVia, setCompletedVia] = useState<CompletedVia>("google");

  const [fullName, setFullName] = useState("");
  const [countryCode, setCountryCode] = useState<string>("+91");
  const [phoneInput, setPhoneInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [challengeId, setChallengeId] = useState<string | null>(null);

  const [otpDigits, setOtpDigits] = useState<string[]>(
    Array(OTP_LENGTH).fill("")
  );
  const [resendSeconds, setResendSeconds] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const [isLoading, setIsLoading] = useState<
    null | "google" | "phone" | "otp" | "email" | "logout"
  >(null);
  const [error, setError] = useState<string | null>(() => {
    const code = searchParams.get("error");
    return code ? (OAUTH_ERROR_LABELS[code] ?? "Authentication failed.") : null;
  });

  useEffect(() => {
    if (step !== "otp" || resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step, resendSeconds]);

  const maskedPhone = (() => {
    const clean = phoneInput.replace(/\D/g, "");
    if (clean.length <= 4) return `${countryCode} ${clean}`;
    return `${countryCode} ••••• ${clean.slice(-4)}`;
  })();

  const handleModeSwitch = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setStep("form");
    setTurnstileToken(null);
    setTurnstileResetKey((k) => k + 1);
  };

  const handleMethodSwitch = (nextMethod: AuthMethod) => {
    setMethod(nextMethod);
    setError(null);
    setStep("form");
    setTurnstileToken(null);
    setTurnstileResetKey((k) => k + 1);
  };

  // [CONFIG]: Google OAuth PKCE initiation — redirects browser to backend `/api/auth/google/start`
  const handleGoogleOAuth = async () => {
    setError(null);
    if (!backendReachable) {
      setError(
        "Auth backend server is not running on port 4000. Start `backend/` (`npm run dev`) to continue."
      );
      return;
    }
    if (!authConfigured) {
      setError(
        "Add your Supabase & Google OAuth keys in backend/.env to enable live Google sign-in."
      );
      return;
    }

    setIsLoading("google");
    window.location.assign(getGoogleOAuthStartUrl(nextPath));
  };

  // [CONFIG]: Phone OTP send handler — enforces E.164 check, rate limits, and Turnstile on backend
  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "signup") {
      const nameCheck = NameSchema.safeParse(fullName);
      if (!nameCheck.success) {
        setError(nameCheck.error.issues[0]?.message ?? "Enter your name");
        return;
      }
    }

    const phoneCheck = PhoneSchema.safeParse(phoneInput);
    if (!phoneCheck.success) {
      setError(phoneCheck.error.issues[0]?.message ?? "Invalid phone number");
      return;
    }

    if (isTurnstileSiteConfigured() && !turnstileToken) {
      setError("Please complete the security verification check below.");
      return;
    }

    setIsLoading("phone");
    try {
      const res = await sendPhoneOtp({
        countryCode,
        phone: phoneCheck.data,
        turnstileToken: turnstileToken ?? undefined,
      });
      setChallengeId(res.challengeId);
      setOtpDigits(Array(OTP_LENGTH).fill(""));
      setResendSeconds(res.cooldownSeconds || OTP_RESEND_SECONDS);
      setStep("otp");
      showToast(`6-digit OTP sent to ${countryCode} ${phoneCheck.data}`);
      window.setTimeout(() => otpRefs.current[0]?.focus(), 60);
    } catch (err) {
      setError(
        err instanceof AuthApiError ? err.message : "Unable to send OTP right now."
      );
    } finally {
      setIsLoading(null);
      setTurnstileToken(null);
      setTurnstileResetKey((k) => k + 1);
    }
  };

  // [CONFIG]: Email magic-link send handler — delivers scanner-safe POST verification link
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "signup") {
      const nameCheck = NameSchema.safeParse(fullName);
      if (!nameCheck.success) {
        setError(nameCheck.error.issues[0]?.message ?? "Enter your name");
        return;
      }
    }

    const emailCheck = EmailSchema.safeParse(emailInput);
    if (!emailCheck.success) {
      setError(emailCheck.error.issues[0]?.message ?? "Invalid email address");
      return;
    }

    if (isTurnstileSiteConfigured() && !turnstileToken) {
      setError("Please complete the security verification check below.");
      return;
    }

    setIsLoading("email");
    try {
      await sendEmailMagicLink({
        email: emailCheck.data,
        fullName: mode === "signup" ? fullName.trim() : undefined,
        turnstileToken: turnstileToken ?? undefined,
      });
      setCompletedVia("email");
      setStep("done");
      showToast("Secure magic link sent to your email!");
    } catch (err) {
      setError(
        err instanceof AuthApiError
          ? err.message
          : "Unable to send magic link right now."
      );
    } finally {
      setIsLoading(null);
      setTurnstileToken(null);
      setTurnstileResetKey((k) => k + 1);
    }
  };

  const handleOtpChange = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    setError(null);
    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;
    const filled = Array.from({ length: OTP_LENGTH }, (_, i) => pasted[i] ?? "");
    setOtpDigits(filled);
    setError(null);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    otpRefs.current[focusIdx]?.focus();
  };

  // [CONFIG]: Phone OTP verification handler — enforces atomic 5-attempt lockout on backend
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = otpDigits.join("");
    if (code.length < OTP_LENGTH) {
      setError(`Enter the full ${OTP_LENGTH}-digit OTP code`);
      return;
    }
    if (!challengeId) {
      setError("Verification session expired. Request a new OTP.");
      return;
    }

    setIsLoading("otp");
    try {
      const { user: verifiedUser } = await verifyPhoneOtp({
        challengeId,
        countryCode,
        phone: phoneInput,
        otp: code,
        fullName: mode === "signup" ? fullName.trim() : undefined,
      });
      setUser(verifiedUser);
      showToast("Phone verified — signed in!");
      router.push(nextPath);
    } catch (err) {
      setError(
        err instanceof AuthApiError ? err.message : "Invalid OTP code."
      );
    } finally {
      setIsLoading(null);
    }
  };

  const handleResendOtp = async () => {
    if (resendSeconds > 0) return;
    setError(null);
    if (isTurnstileSiteConfigured() && !turnstileToken) {
      setError("Complete the security check below before resending OTP.");
      return;
    }

    setIsLoading("phone");
    try {
      const res = await sendPhoneOtp({
        countryCode,
        phone: phoneInput,
        turnstileToken: turnstileToken ?? undefined,
      });
      setChallengeId(res.challengeId);
      setResendSeconds(res.cooldownSeconds || OTP_RESEND_SECONDS);
      setOtpDigits(Array(OTP_LENGTH).fill(""));
      otpRefs.current[0]?.focus();
      showToast("New OTP code sent!");
    } catch (err) {
      setError(
        err instanceof AuthApiError ? err.message : "Wait before retrying."
      );
    } finally {
      setIsLoading(null);
      setTurnstileToken(null);
      setTurnstileResetKey((k) => k + 1);
    }
  };

  const resetAuthFlow = () => {
    setError(null);
    setOtpDigits(Array(OTP_LENGTH).fill(""));
    setStep("form");
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col">
      <StoreNavbar />

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 py-10 sm:py-16 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center w-full">
          {/* Left Editorial Trust Column (Desktop) */}
          <div className="hidden lg:flex lg:col-span-5 flex-col space-y-6 min-w-0">
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-[var(--border-subtle)] bg-surface px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-accent-warm">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Unified Creator &amp; Buyer Vault</span>
            </div>

            <div className="space-y-3">
              <h1 className="font-serif text-4xl xl:text-5xl leading-[1.08] text-text-primary">
                One vault for every license &amp; download.
              </h1>
              <p className="text-sm leading-relaxed text-text-secondary">
                Sign in seamlessly with Google OAuth, Phone OTP, or Email to
                sync your purchased packs, commercial license keys, and wishlist
                across devices.
              </p>
            </div>

            <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-surface text-accent-warm">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-text-primary">
                    Instant Encrypted Zip Access
                  </p>
                  <p className="text-[11px] text-text-muted">
                    Download anytime with verified checksums &amp; updates.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-surface text-accent-warm">
                  <KeyRound className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-text-primary">
                    Lifetime License Key History
                  </p>
                  <p className="text-[11px] text-text-muted">
                    Personal &amp; Commercial receipts saved safely.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Frosted Auth Card */}
          <div className="lg:col-span-7 flex justify-center min-w-0">
            <div className="editorial-card glass-panel w-full max-w-md rounded-3xl p-6 sm:p-8 space-y-6">
              {/* Brand Header */}
              <div className="space-y-2 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface-elevated">
                  <BrandLogo className="h-5 w-5 text-text-primary" />
                </div>
                <h2 className="font-serif text-3xl text-text-primary">
                  {user
                    ? "Your Vault Account"
                    : step === "otp"
                    ? "Enter verification code"
                    : step === "done"
                    ? "Check your inbox"
                    : mode === "signup"
                    ? `Create your ${BRAND_CONFIG.name} account`
                    : `Welcome back`}
                </h2>
                <p className="text-xs text-text-secondary">
                  {user
                    ? "Signed in securely via HttpOnly session cookies."
                    : step === "otp"
                    ? `We sent a 6-digit code to ${maskedPhone}`
                    : step === "done"
                    ? "Click the verification button inside your email to finish signing in."
                    : mode === "signup"
                    ? "Start your digital vault with Google OAuth, Phone OTP, or Email."
                    : "Sign in to access your downloads, licenses, and saved items."}
                </p>
              </div>

              {/* Active Authenticated Account View */}
              {user ? (
                <div className="space-y-4 animate-fade-up">
                  <div className="rounded-2xl border border-[var(--accent-verified)]/35 bg-[var(--accent-verified)]/10 p-5 space-y-2 text-center">
                    <CheckCircle2 className="mx-auto h-6 w-6 text-[var(--accent-verified)]" />
                    <p className="text-sm font-semibold text-text-primary">
                      {user.fullName || user.email || user.phone || "Signed In"}
                    </p>
                    <p className="text-xs text-text-secondary font-mono">
                      {user.email ?? user.phone}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <Link
                      href="/library"
                      className="apple-press flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90"
                    >
                      <span>My Downloads &amp; Licenses</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>

                    <Link
                      href="/account"
                      className="apple-press flex h-10 w-full items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface text-xs font-medium text-text-primary hover:border-[var(--border-hover)]"
                    >
                      Account &amp; Security
                    </Link>

                    <button
                      type="button"
                      disabled={isLoading === "logout"}
                      onClick={async () => {
                        setIsLoading("logout");
                        await logout();
                        setIsLoading(null);
                        showToast("Signed out cleanly");
                      }}
                      className="apple-press flex h-10 w-full items-center justify-center gap-2 rounded-full border border-[var(--border-subtle)] bg-surface text-xs font-medium text-text-primary hover:border-[var(--border-hover)] cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>

                    <button
                      type="button"
                      disabled={isLoading === "logout"}
                      onClick={async () => {
                        setIsLoading("logout");
                        await logoutAll();
                        setIsLoading(null);
                        showToast("Signed out from all devices");
                      }}
                      className="text-[11px] text-text-muted hover:text-rose-400 cursor-pointer py-1"
                    >
                      Sign out from all devices
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Segmented Sign In / Create Account Switcher */}
                  {step === "form" && (
                <div className="grid grid-cols-2 rounded-full border border-[var(--border-subtle)] bg-surface p-1">
                  <button
                    type="button"
                    onClick={() => handleModeSwitch("signin")}
                    className={cn(
                      "apple-press rounded-full py-2 text-xs font-medium cursor-pointer transition-colors",
                      mode === "signin"
                        ? "bg-[var(--bg-pill-active)] text-[var(--text-inverse)] shadow-sm"
                        : "text-text-secondary hover:text-text-primary"
                    )}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch("signup")}
                    className={cn(
                      "apple-press rounded-full py-2 text-xs font-medium cursor-pointer transition-colors",
                      mode === "signup"
                        ? "bg-[var(--bg-pill-active)] text-[var(--text-inverse)] shadow-sm"
                        : "text-text-secondary hover:text-text-primary"
                    )}
                  >
                    Create Account
                  </button>
                </div>
              )}

              {/* STEP 1: FORM (Google OAuth + Phone / Email) */}
              {step === "form" && (
                <div className="space-y-5 animate-fade-up">
                  {/* Google OAuth Button */}
                  <button
                    type="button"
                    onClick={handleGoogleOAuth}
                    disabled={isLoading !== null}
                    className="apple-press flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-white/15 bg-white text-[#161615] text-xs font-semibold hover:bg-white/95 disabled:opacity-60 shadow-md cursor-pointer"
                  >
                    {isLoading === "google" ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Connecting to Google...</span>
                      </>
                    ) : (
                      <>
                        <GoogleColorIcon />
                        <span>
                          {mode === "signup"
                            ? "Sign up with Google"
                            : "Continue with Google"}
                        </span>
                      </>
                    )}
                  </button>

                  {/* Divider */}
                  <div className="flex items-center gap-3">
                    <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                    <span className="font-mono text-[10px] uppercase tracking-wider text-text-muted whitespace-nowrap">
                      OR CONTINUE WITH
                    </span>
                    <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                  </div>

                  {/* Method Switcher: Phone Number vs Email */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleMethodSwitch("phone")}
                      className={cn(
                        "apple-press flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium cursor-pointer transition-colors",
                        method === "phone"
                          ? "border-accent-warm/50 bg-accent-warm/10 text-text-primary"
                          : "border-[var(--border-subtle)] bg-surface text-text-muted hover:text-text-primary"
                      )}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      <span>Phone OTP</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMethodSwitch("email")}
                      className={cn(
                        "apple-press flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium cursor-pointer transition-colors",
                        method === "email"
                          ? "border-accent-warm/50 bg-accent-warm/10 text-text-primary"
                          : "border-[var(--border-subtle)] bg-surface text-text-muted hover:text-text-primary"
                      )}
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Email</span>
                    </button>
                  </div>

                  {/* Phone Form */}
                  {method === "phone" ? (
                    <form onSubmit={handleSendPhoneOtp} className="space-y-3.5">
                      {mode === "signup" && (
                        <div>
                          <label
                            htmlFor="auth-name-phone"
                            className="block text-xs text-text-secondary mb-1.5"
                          >
                            Full Name
                          </label>
                          <div className="relative">
                            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                            <input
                              id="auth-name-phone"
                              type="text"
                              autoComplete="name"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              placeholder="Alex Rivera"
                              className="apple-input h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-elevated pl-10 pr-3.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="auth-phone"
                          className="block text-xs text-text-secondary mb-1.5"
                        >
                          Phone Number
                        </label>
                        <div className="flex gap-2">
                          <select
                            aria-label="Country code"
                            value={countryCode}
                            onChange={(e) => setCountryCode(e.target.value)}
                            className="apple-input h-10 rounded-xl border border-[var(--border-subtle)] bg-surface-elevated px-2.5 font-mono text-xs text-text-primary focus:outline-none shrink-0 cursor-pointer"
                          >
                            {COUNTRY_CODES.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.country} {c.code}
                              </option>
                            ))}
                          </select>

                          <div className="relative flex-1 min-w-0">
                            <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                            <input
                              id="auth-phone"
                              type="tel"
                              inputMode="tel"
                              autoComplete="tel-national"
                              value={phoneInput}
                              onChange={(e) => setPhoneInput(e.target.value)}
                              placeholder="98765 43210"
                              className="apple-input h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-elevated pl-9 pr-3.5 text-sm font-mono text-text-primary placeholder:text-text-muted focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      <TurnstileWidget
                        resetKey={turnstileResetKey}
                        onTokenChange={setTurnstileToken}
                      />

                      {error && <p className="text-xs text-rose-400">{error}</p>}

                      <button
                        type="submit"
                        disabled={isLoading !== null}
                        className="apple-press flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 disabled:opacity-60 shadow-lg cursor-pointer"
                      >
                        {isLoading === "phone" ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Sending 6-Digit OTP...</span>
                          </>
                        ) : (
                          <>
                            <span>
                              {mode === "signup"
                                ? "Verify Phone & Sign Up"
                                : "Send 6-Digit OTP"}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    </form>
                  ) : (
                    /* Email Magic-Link Form */
                    <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                      {mode === "signup" && (
                        <div>
                          <label
                            htmlFor="auth-name-email"
                            className="block text-xs text-text-secondary mb-1.5"
                          >
                            Full Name
                          </label>
                          <div className="relative">
                            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                            <input
                              id="auth-name-email"
                              type="text"
                              autoComplete="name"
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              placeholder="Alex Rivera"
                              className="apple-input h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-elevated pl-10 pr-3.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="auth-email"
                          className="block text-xs text-text-secondary mb-1.5"
                        >
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                          <input
                            id="auth-email"
                            type="email"
                            autoComplete="email"
                            value={emailInput}
                            onChange={(e) => setEmailInput(e.target.value)}
                            placeholder="you@domain.com"
                            className="apple-input h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-elevated pl-10 pr-3.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
                          />
                        </div>
                      </div>

                      <TurnstileWidget
                        resetKey={turnstileResetKey}
                        onTokenChange={setTurnstileToken}
                      />

                      {error && <p className="text-xs text-rose-400">{error}</p>}

                      <button
                        type="submit"
                        disabled={isLoading !== null}
                        className="apple-press flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 disabled:opacity-60 shadow-lg cursor-pointer"
                      >
                        {isLoading === "email" ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Preparing Magic Link...</span>
                          </>
                        ) : (
                          <>
                            <span>
                              {mode === "signup"
                                ? "Create Account with Email"
                                : "Continue with Magic Link"}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* STEP 2: 6-DIGIT PHONE OTP VERIFICATION */}
              {step === "otp" && (
                <form
                  onSubmit={handleVerifyOtp}
                  className="space-y-5 animate-fade-up"
                >
                  <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-surface px-3.5 py-2.5 text-xs">
                    <span className="font-mono text-text-primary">
                      {maskedPhone}
                    </span>
                    <button
                      type="button"
                      onClick={resetAuthFlow}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-warm hover:underline cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      Change
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="grid grid-cols-6 gap-2">
                      {otpDigits.map((digit, index) => (
                        <input
                          key={index}
                          ref={(el) => {
                            otpRefs.current[index] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          autoComplete={
                            index === 0 ? "one-time-code" : undefined
                          }
                          maxLength={1}
                          aria-label={`OTP digit ${index + 1}`}
                          value={digit}
                          onChange={(e) =>
                            handleOtpChange(index, e.target.value)
                          }
                          onKeyDown={(e) => handleOtpKeyDown(index, e)}
                          onPaste={index === 0 ? handleOtpPaste : undefined}
                          className="apple-input h-12 w-full rounded-xl border border-[var(--border-subtle)] bg-surface-elevated text-center font-mono text-lg font-semibold text-text-primary focus:outline-none"
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-text-muted pt-1">
                      <span>5 attempts max · 5m expiry</span>
                      <button
                        type="button"
                        disabled={resendSeconds > 0}
                        onClick={handleResendOtp}
                        className="font-medium text-accent-warm disabled:text-text-muted disabled:cursor-not-allowed hover:underline cursor-pointer"
                      >
                        {resendSeconds > 0
                          ? `Resend in ${resendSeconds}s`
                          : "Resend OTP"}
                      </button>
                    </div>
                  </div>

                  {resendSeconds === 0 && (
                    <TurnstileWidget
                      resetKey={turnstileResetKey}
                      onTokenChange={setTurnstileToken}
                    />
                  )}

                  {error && <p className="text-xs text-rose-400">{error}</p>}

                  <button
                    type="submit"
                    disabled={isLoading !== null}
                    className="apple-press flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-pill-active)] px-5 text-xs font-semibold text-[var(--text-inverse)] hover:opacity-90 disabled:opacity-60 shadow-lg cursor-pointer"
                  >
                    {isLoading === "otp" ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Verifying Code...</span>
                      </>
                    ) : (
                      <>
                        <span>Verify &amp; Continue</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={resetAuthFlow}
                    className="flex w-full items-center justify-center gap-1.5 text-xs text-text-muted hover:text-text-primary cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to sign-in options</span>
                  </button>
                </form>
              )}

              {/* STEP 3: EMAIL MAGIC LINK SENT CONFIRMATION */}
              {step === "done" && (
                <div className="space-y-4 animate-fade-up">
                  <div className="rounded-2xl border border-[var(--accent-verified)]/35 bg-[var(--accent-verified)]/10 p-5 space-y-2.5 text-center">
                    <CheckCircle2 className="mx-auto h-6 w-6 text-[var(--accent-verified)]" />
                    <p className="text-sm font-semibold text-text-primary">
                      {completedVia === "email"
                        ? `Magic Link Sent to ${emailInput}`
                        : "Signed In Successfully"}
                    </p>
                    {fullName.trim() && (
                      <p className="text-xs text-text-secondary">
                        Welcome, {fullName.trim()}!
                      </p>
                    )}
                    <p className="text-[11px] text-text-muted leading-relaxed">
                      Open the email in your inbox and click the confirmation
                      button to complete secure authentication.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={resetAuthFlow}
                      className="apple-press flex h-10 w-full items-center justify-center rounded-full border border-[var(--border-subtle)] bg-surface text-xs font-medium text-text-primary hover:border-[var(--border-hover)] cursor-pointer"
                    >
                      Try another sign-in method
                    </button>
                  </div>
                </div>
              )}
                </>
              )}

              {/* Footer Trust + Legal Links */}
              <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)] text-center">
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-text-muted">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-verified)] shrink-0" />
                  <span>
                    {backendReachable && authConfigured
                      ? "Encrypted HttpOnly Sessions · PKCE + Rate-Limited OTP"
                      : "Auth Backend Ready · Configure Supabase Keys in backend/.env"}
                  </span>
                </p>
                <p className="text-[10px] text-text-muted">
                  By continuing, you agree to our{" "}
                  <Link
                    href="/legal/terms"
                    className="text-text-secondary hover:text-text-primary underline"
                  >
                    Terms
                  </Link>{" "}
                  &amp;{" "}
                  <Link
                    href="/legal/privacy"
                    className="text-text-secondary hover:text-text-primary underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <EditorialFooter />
      <CartDrawer />
    </div>
  );
}
