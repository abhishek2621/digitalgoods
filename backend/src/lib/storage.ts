/**
 * ============================================================================
 * FILE: backend/src/lib/storage.ts
 * PURPOSE: Private object storage signed-URL generator supporting both Supabase
 *          Private Storage and Cloudflare R2 / AWS S3 (AWS SigV4 presigned URLs).
 *          Strictly enforces 5-minute (300s) download TTL, path traversal safety,
 *          and `Content-Disposition: attachment` download headers.
 * ============================================================================
 */
import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isS3StorageConfigured, type BackendEnv } from "../config/env.js";

// [CONFIG]: Temporary signed archive download link lifetime (5 minutes = 300 seconds)
export const SIGNED_DOWNLOAD_TTL_SECONDS = 300;

// [CONFIG]: Temporary presigned `.zip` upload link lifetime for Admin Portal (10 minutes)
export const SIGNED_UPLOAD_TTL_SECONDS = 600;

export interface SignedUrlResult {
  signedUrl: string;
  expiresInSeconds: number;
  provider: "supabase" | "r2";
}

/**
 * Validates and sanitizes private object storage keys to block path traversal (`..`),
 * null bytes, leading slashes, or non-`.zip` release archives.
 */
export function sanitizeArchiveObjectKey(rawKey: string): string | null {
  const trimmed = rawKey.trim().replace(/^\/+/, "");
  if (
    !trimmed ||
    trimmed.includes("..") ||
    trimmed.includes("\\") ||
    /[\x00-\x1f\x7f]/.test(trimmed) ||
    !/^[a-zA-Z0-9/_\-.]+\.zip$/i.test(trimmed)
  ) {
    return null;
  }
  return trimmed;
}

export function sanitizeDownloadFilename(rawName: string): string {
  const base = rawName
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-");
  return base.toLowerCase().endsWith(".zip") ? base : `${base}.zip`;
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function sha256Hex(data: string): string {
  return crypto.createHash("sha256").update(data, "utf8").digest("hex");
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

/**
 * Generates an AWS Signature Version 4 (SigV4) presigned URL for Cloudflare R2
 * or AWS S3 private buckets using zero external SDK dependencies.
 */
export function createS3PresignedUrl(params: {
  method: "GET" | "PUT";
  endpoint: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  objectKey: string;
  expiresInSeconds: number;
  downloadFileName?: string;
  now?: Date;
}): string {
  const safeKey = sanitizeArchiveObjectKey(params.objectKey);
  if (!safeKey) {
    throw new Error("Invalid archive storage object key.");
  }

  const endpointUrl = new URL(params.endpoint);
  const host = endpointUrl.host;
  const now = params.now ?? new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const scope = `${dateStamp}/${params.region}/s3/aws4_request`;

  const encodedKey = safeKey
    .split("/")
    .map((segment) => encodeRfc3986(segment))
    .join("/");
  const canonicalUri = `/${encodeRfc3986(params.bucket)}/${encodedKey}`;

  const queryMap: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${params.accessKeyId}/${scope}`,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(params.expiresInSeconds),
    "X-Amz-SignedHeaders": "host",
  };

  if (params.method === "GET" && params.downloadFileName) {
    const safeFile = sanitizeDownloadFilename(params.downloadFileName);
    queryMap["response-content-disposition"] = `attachment; filename="${safeFile}"`;
  }

  const canonicalQuery = Object.keys(queryMap)
    .sort()
    .map((k) => `${encodeRfc3986(k)}=${encodeRfc3986(queryMap[k] ?? "")}`)
    .join("&");

  const canonicalHeaders = `host:${host}\n`;
  const canonicalRequest = [
    params.method,
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    "host",
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    scope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${params.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, params.region);
  const kService = hmacSha256(kRegion, "s3");
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto
    .createHmac("sha256", kSigning)
    .update(stringToSign, "utf8")
    .digest("hex");

  return `${endpointUrl.origin}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

/**
 * Generates a short-lived (5-minute) signed download URL from the configured
 * private bucket (`supabase` or Cloudflare `r2` / S3).
 */
export async function createPrivateDownloadSignedUrl(params: {
  env: BackendEnv;
  admin: SupabaseClient;
  bucket: string;
  objectKey: string;
  fileName: string;
}): Promise<SignedUrlResult> {
  const safeKey = sanitizeArchiveObjectKey(params.objectKey);
  if (!safeKey) {
    throw new Error("Invalid storage object path.");
  }
  const safeFile = sanitizeDownloadFilename(params.fileName);

  if (params.env.STORAGE_PROVIDER === "r2") {
    if (!isS3StorageConfigured(params.env)) {
      throw new Error("Cloudflare R2 / S3 credentials are not configured.");
    }
    const signedUrl = createS3PresignedUrl({
      method: "GET",
      endpoint: params.env.S3_ENDPOINT,
      region: params.env.S3_REGION,
      accessKeyId: params.env.S3_ACCESS_KEY_ID,
      secretAccessKey: params.env.S3_SECRET_ACCESS_KEY,
      bucket: params.bucket || params.env.PRIVATE_STORAGE_BUCKET,
      objectKey: safeKey,
      expiresInSeconds: SIGNED_DOWNLOAD_TTL_SECONDS,
      downloadFileName: safeFile,
    });
    return {
      signedUrl,
      expiresInSeconds: SIGNED_DOWNLOAD_TTL_SECONDS,
      provider: "r2",
    };
  }

  const targetBucket = params.bucket || params.env.PRIVATE_STORAGE_BUCKET;
  const { data, error } = await params.admin.storage
    .from(targetBucket)
    .createSignedUrl(safeKey, SIGNED_DOWNLOAD_TTL_SECONDS, {
      download: safeFile,
    });

  if (error || !data?.signedUrl) {
    throw new Error(
      error?.message ?? "Unable to generate signed storage download URL."
    );
  }

  return {
    signedUrl: data.signedUrl,
    expiresInSeconds: SIGNED_DOWNLOAD_TTL_SECONDS,
    provider: "supabase",
  };
}

/**
 * Generates a short-lived private `.zip` upload URL for Admin uploads (`admin` role only).
 */
export async function createPrivateUploadSignedUrl(params: {
  env: BackendEnv;
  admin: SupabaseClient;
  objectKey: string;
}): Promise<{ uploadUrl: string; expiresInSeconds: number; provider: "supabase" | "r2" }> {
  const safeKey = sanitizeArchiveObjectKey(params.objectKey);
  if (!safeKey) {
    throw new Error("Upload object key must be a valid `.zip` path.");
  }

  if (params.env.STORAGE_PROVIDER === "r2") {
    if (!isS3StorageConfigured(params.env)) {
      throw new Error("Cloudflare R2 / S3 credentials are not configured.");
    }
    const uploadUrl = createS3PresignedUrl({
      method: "PUT",
      endpoint: params.env.S3_ENDPOINT,
      region: params.env.S3_REGION,
      accessKeyId: params.env.S3_ACCESS_KEY_ID,
      secretAccessKey: params.env.S3_SECRET_ACCESS_KEY,
      bucket: params.env.PRIVATE_STORAGE_BUCKET,
      objectKey: safeKey,
      expiresInSeconds: SIGNED_UPLOAD_TTL_SECONDS,
    });
    return {
      uploadUrl,
      expiresInSeconds: SIGNED_UPLOAD_TTL_SECONDS,
      provider: "r2",
    };
  }

  const { data, error } = await params.admin.storage
    .from(params.env.PRIVATE_STORAGE_BUCKET)
    .createSignedUploadUrl(safeKey, { upsert: true });

  if (error || !data?.signedUrl) {
    throw new Error(
      error?.message ?? "Unable to generate signed storage upload URL."
    );
  }

  return {
    uploadUrl: data.signedUrl,
    expiresInSeconds: SIGNED_UPLOAD_TTL_SECONDS,
    provider: "supabase",
  };
}
