/**
 * ============================================================================
 * FILE: backend/src/routes/downloads.ts
 * PURPOSE: Protected archive delivery endpoints:
 *          - POST /downloads/sign: Verifies logged-in buyer session, DB paid
 *            license ownership, and atomic download quota (< 5), then issues a
 *            5-minute (300s) temporary signed URL from the private bucket.
 *          - POST /downloads/admin/upload-url: Admin-only signed `.zip` upload
 *            URL for placing paid archives into the private bucket.
 * ============================================================================
 */
import { Hono } from "hono";
import { z } from "zod";
import { isSupabaseConfigured, type BackendEnv } from "../config/env.js";
import { recordAuthAudit } from "../lib/audit.js";
import type { AuthSecurityStore } from "../lib/rateLimit.js";
import {
  SIGNED_DOWNLOAD_TTL_SECONDS,
  createPrivateDownloadSignedUrl,
  createPrivateUploadSignedUrl,
  sanitizeArchiveObjectKey,
  sanitizeDownloadFilename,
} from "../lib/storage.js";
import { createSupabaseServiceClient } from "../lib/supabaseAdmin.js";
import {
  getHashedClientIp,
  requireAdminSession,
  resolveAuthenticatedUser,
} from "../middleware/security.js";

const SignDownloadBodySchema = z.object({
  licenseKey: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^KV-(ASST|BNDL)-[A-Z0-9-]{4,32}$/,
      "Invalid commercial license key format."
    ),
});

const AdminUploadBodySchema = z.object({
  itemId: z.string().trim().min(1).max(80),
  fileName: z.string().trim().min(5).max(120),
});

interface ClaimedLicenseRow {
  license_id: string;
  item_id: string;
  slug: string;
  downloads_used: number;
  max_downloads: number;
}

export function createDownloadRoutes(
  env: BackendEnv,
  store: AuthSecurityStore
) {
  const router = new Hono();

  // --------------------------------------------------------------------------
  // 1. Buyer Protected 5-Minute Signed Download Endpoint
  // --------------------------------------------------------------------------
  router.post("/sign", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const ipRate = await store.checkIpLimit(ipHash);
    if (!ipRate.allowed) {
      c.header("Retry-After", String(ipRate.retryAfterSeconds));
      return c.json({ error: ipRate.reason }, 429);
    }

    const { user } = await resolveAuthenticatedUser(c, env);
    if (!user) {
      return c.json(
        {
          error: "Please sign in to access your encrypted vault downloads.",
          code: "UNAUTHORIZED",
        },
        401
      );
    }

    const rawBody = await c.req.json().catch(() => null);
    const parsed = SignDownloadBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json({ error: "Valid license key is required." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json(
        {
          error: "Private storage backend is not configured in backend/.env yet.",
          code: "STORAGE_NOT_CONFIGURED",
        },
        503
      );
    }

    const admin = createSupabaseServiceClient(env);
    const licenseKey = parsed.data.licenseKey;

    // Atomic check-and-increment RPC: verifies login user ownership + paid order + non-revoked + < 5 downloads
    const { data: claimedData, error: rpcErr } = await admin.rpc(
      "claim_license_download",
      {
        p_user_id: user.id,
        p_license_key: licenseKey,
      }
    );

    if (rpcErr) {
      return c.json({ error: "Unable to verify license download quota." }, 500);
    }

    const claimed = Array.isArray(claimedData)
      ? (claimedData[0] as ClaimedLicenseRow | undefined)
      : undefined;

    if (!claimed) {
      // Determine specific non-leaky refusal reason strictly scoped to `user.id`
      const { data: existing } = await admin
        .from("licenses")
        .select(
          "id, downloads_used, max_downloads, revoked_at, orders!inner(status)"
        )
        .eq("user_id", user.id)
        .eq("license_key", licenseKey)
        .maybeSingle();

      if (!existing) {
        await recordAuthAudit(env, {
          eventType: "download_sign_denied",
          userId: user.id,
          ipHash,
          success: false,
          reason: "license_not_owned",
        });
        return c.json(
          { error: "Purchased license not found for your account." },
          404
        );
      }

      if (existing.revoked_at) {
        return c.json({ error: "This license has been revoked." }, 403);
      }

      const ord = existing.orders as unknown as { status?: string } | null;
      if (ord?.status !== "paid") {
        return c.json(
          { error: "Order payment must be verified before downloading." },
          403
        );
      }

      if (existing.downloads_used >= existing.max_downloads) {
        await recordAuthAudit(env, {
          eventType: "download_limit_reached",
          userId: user.id,
          ipHash,
          success: false,
          reason: `${existing.downloads_used}/${existing.max_downloads}`,
        });
        return c.json(
          {
            error: `Maximum download limit (${existing.max_downloads}/${existing.max_downloads}) reached for this license.`,
            code: "DOWNLOAD_LIMIT_REACHED",
          },
          429
        );
      }

      return c.json({ error: "Download authorization failed." }, 403);
    }

    const { data: assetObj } = await admin
      .from("asset_storage_objects")
      .select("storage_bucket, object_key, file_name")
      .eq("item_id", claimed.item_id)
      .maybeSingle();

    const targetBucket =
      assetObj?.storage_bucket || env.PRIVATE_STORAGE_BUCKET;
    const targetKey =
      assetObj?.object_key || `releases/products/${claimed.slug}.zip`;
    const fileName =
      assetObj?.file_name || sanitizeDownloadFilename(`${claimed.slug}-digitalgoods.zip`);

    try {
      const signed = await createPrivateDownloadSignedUrl({
        env,
        admin,
        bucket: targetBucket,
        objectKey: targetKey,
        fileName,
      });

      const expiresAt = new Date(
        Date.now() + SIGNED_DOWNLOAD_TTL_SECONDS * 1000
      ).toISOString();

      await admin.from("download_audit_logs").insert({
        user_id: user.id,
        license_id: claimed.license_id,
        item_id: claimed.item_id,
        storage_provider: signed.provider,
        ip_hash: ipHash,
        expires_at: expiresAt,
      });

      await recordAuthAudit(env, {
        eventType: "download_signed_url_issued",
        userId: user.id,
        ipHash,
        success: true,
      });

      return c.json({
        signedUrl: signed.signedUrl,
        expiresInSeconds: signed.expiresInSeconds,
        fileName,
        downloadsUsed: claimed.downloads_used,
        maxDownloads: claimed.max_downloads,
      });
    } catch {
      // Roll back the claimed download credit if storage provider fails to sign
      await admin
        .from("licenses")
        .update({ downloads_used: Math.max(0, claimed.downloads_used - 1) })
        .eq("id", claimed.license_id);

      return c.json(
        {
          error:
            "Archive file is missing in private storage or storage credentials failed.",
        },
        502
      );
    }
  });

  // --------------------------------------------------------------------------
  // 2. Admin-Only Private Archive Upload URL Generator (Future Admin Portal)
  // --------------------------------------------------------------------------
  router.post("/admin/upload-url", async (c) => {
    const ipHash = getHashedClientIp(c, env);
    const { user, denied } = await requireAdminSession(
      c,
      env,
      "admin_upload_denied"
    );
    if (denied || !user) return denied!;

    const rawBody = await c.req.json().catch(() => null);
    const parsed = AdminUploadBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json({ error: "Invalid itemId or `.zip` filename." }, 400);
    }

    if (!isSupabaseConfigured(env)) {
      return c.json(
        { error: "Storage backend is not configured yet.", code: "STORAGE_NOT_CONFIGURED" },
        503
      );
    }

    const admin = createSupabaseServiceClient(env);
    const { data: item } = await admin
      .from("catalog_items")
      .select("id, item_type, slug")
      .eq("id", parsed.data.itemId)
      .maybeSingle();

    if (!item) {
      return c.json({ error: "Catalog item not found." }, 404);
    }

    const safeFile = sanitizeDownloadFilename(parsed.data.fileName);
    const folder = item.item_type === "bundle" ? "bundles" : "products";
    const objectKey = sanitizeArchiveObjectKey(
      `releases/${folder}/${item.slug}/${safeFile}`
    );

    if (!objectKey) {
      return c.json({ error: "Invalid archive filename." }, 400);
    }

    let signedUpload;
    try {
      signedUpload = await createPrivateUploadSignedUrl({
        env,
        admin,
        objectKey,
      });
    } catch {
      return c.json(
        {
          error:
            "Unable to generate archive upload URL. Verify storage credentials and bucket settings.",
        },
        502
      );
    }

    const { error: upsertErr } = await admin
      .from("asset_storage_objects")
      .upsert(
        {
          item_id: item.id,
          storage_bucket: env.PRIVATE_STORAGE_BUCKET,
          object_key: objectKey,
          file_name: safeFile,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "item_id" }
      );

    if (upsertErr) {
      return c.json(
        { error: "Unable to record archive metadata in database." },
        500
      );
    }

    await recordAuthAudit(env, {
      eventType: "admin_upload_url_issued",
      userId: user.id,
      ipHash,
      success: true,
    });

    return c.json({
      uploadUrl: signedUpload.uploadUrl,
      objectKey,
      bucket: env.PRIVATE_STORAGE_BUCKET,
      expiresInSeconds: signedUpload.expiresInSeconds,
    });
  });

  return router;
}
