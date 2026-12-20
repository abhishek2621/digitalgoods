/**
 * ============================================================================
 * FILE: src/services/downloadService.ts
 * PURPOSE: Client download adapter calling backend `POST /api/downloads/sign`
 *          (which enforces login ownership, paid license verification, and
 *          5-download quota before returning a 5-minute private signed URL).
 *          Falls back to local preview mode ONLY when backend storage env keys
 *          are not configured yet.
 *
 * MODIFY THIS FILE WHEN:
 * - Adjusting download request payload or client error handling
 *
 * DO NOT MODIFY HERE FOR:
 * - Private storage signing & quota enforcement — edit backend/src/routes/downloads.ts
 * - Library UI download button state — edit src/app/library/page.tsx
 * ============================================================================
 */
import type { DownloadUrlResponse } from "@/types/store";

export interface SignedDownloadResult extends DownloadUrlResponse {
  downloadsUsed?: number;
  maxDownloads?: number;
  isPreviewFallback?: boolean;
}

// [CONFIG]: Signed URL endpoint proxied to backend private storage signer
export async function requestSignedDownloadUrl(
  slug: string,
  licenseKey: string
): Promise<SignedDownloadResult> {
  try {
    const res = await fetch("/api/downloads/sign", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ licenseKey }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
      signedUrl?: string;
      expiresInSeconds?: number;
      fileName?: string;
      downloadsUsed?: number;
      maxDownloads?: number;
    };

    if (res.ok && data.signedUrl) {
      return {
        signedUrl: data.signedUrl,
        expiresInSeconds: data.expiresInSeconds ?? 300,
        fileName: data.fileName ?? `${slug}-digitalgoods.zip`,
        downloadsUsed: data.downloadsUsed,
        maxDownloads: data.maxDownloads,
      };
    }

    // Only allow simulated preview token when backend/storage env keys are unconfigured in local dev
    if (
      process.env.NODE_ENV !== "production" &&
      res.status === 503 &&
      data.code === "STORAGE_NOT_CONFIGURED"
    ) {
      const safeToken = encodeURIComponent(`${slug}-${licenseKey}`.slice(0, 24));
      return {
        signedUrl: `#secure-download-${safeToken}`,
        expiresInSeconds: 300,
        fileName: `${slug}-digitalgoods.zip`,
        isPreviewFallback: true,
      };
    }

    throw new Error(data.error ?? "Unable to authorize archive download.");
  } catch (err) {
    // Graceful local-dev preview fallback ONLY outside production
    if (process.env.NODE_ENV !== "production" && err instanceof TypeError) {
      const safeToken = encodeURIComponent(`${slug}-${licenseKey}`.slice(0, 24));
      return {
        signedUrl: `#secure-download-${safeToken}`,
        expiresInSeconds: 300,
        fileName: `${slug}-digitalgoods.zip`,
        isPreviewFallback: true,
      };
    }
    if (err instanceof TypeError) {
      throw new Error(
        "Unable to reach download server. Please check your connection and retry."
      );
    }
    throw err;
  }
}
