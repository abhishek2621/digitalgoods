/**
 * ============================================================================
 * FILE: src/lib/useEscapeKey.ts
 * PURPOSE: Client React hook that registers a window Escape-key listener while
 *          a modal, drawer, or overlay is active.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing global keyboard-dismissal behavior for modals and drawers
 *
 * DO NOT MODIFY HERE FOR:
 * - Component-specific modal state or backdrop click handlers (see modal/drawer components)
 * ============================================================================
 */
"use client";

import { useEffect } from "react";

/**
 * Invokes `onEscape` when the Escape key is pressed while `isActive` is true.
 */
export function useEscapeKey(isActive: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!isActive) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onEscape();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isActive, onEscape]);
}
