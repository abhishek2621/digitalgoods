/**
 * ============================================================================
 * FILE: src/lib/useLocalStorageState.ts
 * PURPOSE: SSR-safe React 19 hook backed by window.localStorage and
 *          useSyncExternalStore for cross-tab and same-tab state sync.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing localStorage serialization, fallback handling, or sync event channel
 *
 * DO NOT MODIFY HERE FOR:
 * - Specific store state keys or cart/library business logic (see src/context/StoreContext.tsx)
 * ============================================================================
 */
"use client";

import { useCallback, useSyncExternalStore } from "react";

// [CONFIG]: Custom DOM event name used to sync localStorage writes across components in the same tab
const LOCAL_STORAGE_EVENT = "kv-local-storage";

/**
 * SSR-safe, React 19 lint-compliant hook backed by localStorage via useSyncExternalStore.
 */
export function useLocalStorageState<T>(
  key: string,
  fallbackValue: T
): [T, (updater: T | ((prev: T) => T)) => void] {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const handleStorage = (e: Event) => {
        if (e instanceof StorageEvent && e.key && e.key !== key) return;
        if (e instanceof CustomEvent && e.detail !== key) return;
        onStoreChange();
      };
      window.addEventListener("storage", handleStorage);
      window.addEventListener(LOCAL_STORAGE_EVENT, handleStorage);
      return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(LOCAL_STORAGE_EVENT, handleStorage);
      };
    },
    [key]
  );

  const getSnapshot = useCallback((): string | null => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }, [key]);

  const raw = useSyncExternalStore(subscribe, getSnapshot, () => null);

  let value: T = fallbackValue;
  if (raw !== null) {
    try {
      value = JSON.parse(raw) as T;
    } catch {
      value = fallbackValue;
    }
  }

  const setValue = useCallback(
    (updater: T | ((prev: T) => T)) => {
      let current = fallbackValue;
      try {
        const existing = window.localStorage.getItem(key);
        if (existing !== null) current = JSON.parse(existing) as T;
      } catch {
        current = fallbackValue;
      }

      const next =
        typeof updater === "function"
          ? (updater as (prev: T) => T)(current)
          : updater;

      try {
        window.localStorage.setItem(key, JSON.stringify(next));
        window.dispatchEvent(
          new CustomEvent(LOCAL_STORAGE_EVENT, { detail: key })
        );
      } catch {
        // Ignore storage write errors
      }
    },
    [key, fallbackValue]
  );

  return [value, setValue];
}
