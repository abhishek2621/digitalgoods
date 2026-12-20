"use client";

import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { verifyAdminEmailMagicLink } from "@/services/adminService";

const subscribeNoop = () => () => {};
const getWindowHash = () => window.location.hash;
const getServerHash = () => "";

function VerifyAdminEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { setUser } = useAdminAuth();

  const rawHash = useSyncExternalStore(
    subscribeNoop,
    getWindowHash,
    getServerHash
  );
  const hashParams = new URLSearchParams(
    rawHash.startsWith("#") ? rawHash.slice(1) : rawHash
  );

  const tokenHash = searchParams.get("token_hash") ?? "";
  const txId = searchParams.get("tx") ?? undefined;
  const accessToken = hashParams.get("access_token") ?? "";
  const refreshToken = hashParams.get("refresh_token") ?? "";
  const hasValidToken = Boolean(tokenHash || (accessToken && refreshToken));

  const rawType = searchParams.get("type") ?? hashParams.get("type") ?? "magiclink";
  const linkType: "magiclink" | "email" | "signup" =
    rawType === "email" || rawType === "signup" ? rawType : "magiclink";

  const [status, setStatus] = useState<
    "verifying" | "approved" | "success" | "error"
  >(hasValidToken ? "verifying" : "error");
  const [errorMessage, setErrorMessage] = useState<string>(
    hasValidToken
      ? ""
      : "Invalid or incomplete magic link. Please request a fresh admin login link."
  );

  useEffect(() => {
    if (!hasValidToken) return;

    let active = true;
    verifyAdminEmailMagicLink(
      tokenHash
        ? { tokenHash, type: linkType, txId }
        : { accessToken, refreshToken, type: linkType, txId }
    )
      .then((res) => {
        if (!active) return;
        if (res.approvedOnDevice) {
          setStatus("approved");
          return;
        }
        if (res.user) {
          setUser(res.user);
          setStatus("success");
          router.replace("/");
          return;
        }
        setStatus("approved");
      })
      .catch((err: unknown) => {
        if (!active) return;
        setStatus("error");
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Magic link verification failed. Please request a fresh admin login link."
        );
      });

    return () => {
      active = false;
    };
  }, [hasValidToken, tokenHash, accessToken, refreshToken, linkType, txId, router, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas text-text-primary p-6">
      <div className="admin-card w-full max-w-md rounded-2xl p-8 space-y-5">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-[0.2em] text-accent-warm font-mono font-medium">
            DigitalGoods Admin
          </p>
          <h1 className="text-xl font-semibold tracking-tight">
            {status === "verifying" && "Verifying admin magic link..."}
            {status === "approved" && "Login approved"}
            {status === "success" && "Admin session verified"}
            {status === "error" && "Verification failed"}
          </h1>
        </div>

        {status === "verifying" && (
          <p className="text-xs text-text-secondary">
            Checking your admin role and confirming your sign-in request.
          </p>
        )}

        {status === "approved" && (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-xs text-emerald-800 dark:text-emerald-200 leading-relaxed">
              Your admin sign-in has been confirmed on this device. The Admin Portal
              is now opening automatically on your laptop.
            </div>
            <p className="text-xs text-text-muted">
              You can safely close this tab on your phone.
            </p>
          </div>
        )}

        {status === "success" && (
          <p className="text-xs text-accent-warm font-medium">
            Signed in as administrator. Redirecting to home dashboard...
          </p>
        )}

        {status === "error" && (
          <div className="space-y-4">
            <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
              {errorMessage}
            </div>
            <Link
              href="/login"
              className="polaris-btn-primary inline-flex w-full h-10 items-center justify-center rounded-lg px-4 text-xs font-semibold"
            >
              Back to Admin Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyAdminEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-canvas text-text-muted text-xs font-mono">
          Loading verification...
        </div>
      }
    >
      <VerifyAdminEmailContent />
    </Suspense>
  );
}
