/**
 * ============================================================================
 * FILE: src/lib/cn.ts
 * PURPOSE: Lightweight className concatenation utility for conditional Tailwind
 *          CSS classes across UI components.
 *
 * MODIFY THIS FILE WHEN:
 * - Replacing the simple joiner with clsx or tailwind-merge if conflict resolution is needed
 *
 * DO NOT MODIFY HERE FOR:
 * - Component-specific styling or CSS design tokens (see src/app/globals.css)
 * ============================================================================
 */
/**
 * Joins truthy class names into a single space-delimited string.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
