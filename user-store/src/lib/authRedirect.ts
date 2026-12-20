/**
 * ============================================================================
 * FILE: src/lib/authRedirect.ts
 * PURPOSE: Pure URL helpers for safe post-login return redirects (`?next=`).
 *          Prevents open redirects by strictly allowing single-slash internal
 *          storefront paths and excluding auth entry routes.
 *
 * MODIFY THIS FILE WHEN:
 * - Adjusting default landing route after authentication
 * - Adding additional auth routes that should never be used as `?next=` targets
 *
 * DO NOT MODIFY HERE FOR:
 * - React hooks or toast navigation (see src/lib/useRequireAuth.ts)
 * ============================================================================
 */

const BLOCKED_RETURN_PREFIXES = ["/login", "/signup", "/auth"];

/**
 * Validates an internal `next` path to block protocol-relative or external URLs.
 */
export function sanitizeNextPath(
  rawNext: string | null | undefined,
  fallback = "/"
): string {
  if (!rawNext) return fallback;
  const trimmed = rawNext.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return fallback;
  }

  const normalizedLower = trimmed.toLowerCase();
  if (
    BLOCKED_RETURN_PREFIXES.some(
      (prefix) =>
        normalizedLower === prefix ||
        normalizedLower.startsWith(`${prefix}/`) ||
        normalizedLower.startsWith(`${prefix}?`)
    )
  ) {
    return fallback;
  }

  return trimmed;
}

/**
 * Builds `/login` URL preserving a safe `?next=` destination when provided.
 */
export function buildLoginUrl(currentPath?: string | null): string {
  const safeTarget = sanitizeNextPath(currentPath, "");
  if (!safeTarget || safeTarget === "/") {
    return "/login";
  }
  return `/login?next=${encodeURIComponent(safeTarget)}`;
}
