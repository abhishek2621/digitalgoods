/**
 * ============================================================================
 * FILE: backend/tests/downloadsSecurity.test.ts
 * PURPOSE: Automated security tests for private archive storage signing,
 *          path traversal blocking, 5-minute SigV4 TTL enforcement, CSRF checks,
 *          and authenticated download / admin upload route guards.
 * ============================================================================
 */
import { describe, expect, it } from "vitest";
import { createBackendApp } from "../src/app.js";
import { loadBackendEnv } from "../src/config/env.js";
import {
  SIGNED_DOWNLOAD_TTL_SECONDS,
  createS3PresignedUrl,
  sanitizeArchiveObjectKey,
  sanitizeDownloadFilename,
} from "../src/lib/storage.js";

const TEST_ENV = loadBackendEnv({
  NODE_ENV: "test",
  PORT: "4000",
  FRONTEND_ORIGIN: "http://localhost:3000",
  AUTH_COOKIE_SECRET: "test-secret-key-at-least-32-characters-long-0001",
});

describe("Private archive path sanitization & 5-minute SigV4 URLs", () => {
  it("blocks path traversal, backslashes, null bytes, and non-zip files", () => {
    expect(sanitizeArchiveObjectKey("../secret/keys.zip")).toBeNull();
    expect(sanitizeArchiveObjectKey("releases/../../etc/passwd.zip")).toBeNull();
    expect(sanitizeArchiveObjectKey("releases\\pack.zip")).toBeNull();
    expect(sanitizeArchiveObjectKey("releases/malware.exe")).toBeNull();
    expect(sanitizeArchiveObjectKey("releases/pack.zip\x00.png")).toBeNull();

    expect(
      sanitizeArchiveObjectKey(
        "/releases/products/aether-cyber-vrm-avatar-studio.zip"
      )
    ).toBe("releases/products/aether-cyber-vrm-avatar-studio.zip");
  });

  it("sanitizes download filenames strictly to safe `.zip` attachment names", () => {
    expect(sanitizeDownloadFilename("my pack/../../v1")).toBe(
      "my-pack-..-..-v1.zip"
    );
    expect(sanitizeDownloadFilename("aether-vrm.zip")).toBe("aether-vrm.zip");
  });

  it("generates a 5-minute (300s) Cloudflare R2 / S3 SigV4 presigned GET URL with attachment header", () => {
    expect(SIGNED_DOWNLOAD_TTL_SECONDS).toBe(300);

    const url = new URL(
      createS3PresignedUrl({
        method: "GET",
        endpoint: "https://example-account.r2.cloudflarestorage.com",
        region: "auto",
        accessKeyId: "AKIAIOSFODNN7EXAMPLE",
        secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
        bucket: "vault-releases",
        objectKey: "releases/products/aether-cyber-vrm-avatar-studio.zip",
        expiresInSeconds: SIGNED_DOWNLOAD_TTL_SECONDS,
        downloadFileName: "aether-cyber-vrm-avatar-studio-kromavault.zip",
        now: new Date("2026-12-20T00:00:00.000Z"),
      })
    );

    expect(url.searchParams.get("X-Amz-Algorithm")).toBe("AWS4-HMAC-SHA256");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.searchParams.get("X-Amz-Date")).toBe("20261220T000000Z");
    expect(url.searchParams.get("response-content-disposition")).toContain(
      'attachment; filename="aether-cyber-vrm-avatar-studio-kromavault.zip"'
    );
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[a-f0-9]{64}$/);
  });
});

describe("Protected /downloads HTTP access & CSRF controls", () => {
  it("blocks cross-origin download sign requests with 403", async () => {
    const { app } = createBackendApp(TEST_ENV);

    const res = await app.request("/downloads/sign", {
      method: "POST",
      headers: {
        Origin: "https://evil-site.example",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ licenseKey: "KV-ASST-1234-ABCD" }),
    });
    expect(res.status).toBe(403);
  });

  it("requires authenticated buyer session on POST /downloads/sign", async () => {
    const { app } = createBackendApp(TEST_ENV);

    const res = await app.request("/downloads/sign", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ licenseKey: "KV-ASST-1234-ABCD" }),
    });
    expect(res.status).toBe(401);
  });

  it("requires authenticated admin session on POST /downloads/admin/upload-url", async () => {
    const { app } = createBackendApp(TEST_ENV);

    const res = await app.request("/downloads/admin/upload-url", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        itemId: "prod-aether-vrm",
        fileName: "aether-v1.zip",
      }),
    });
    expect(res.status).toBe(401);
  });
});
