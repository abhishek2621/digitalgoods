/**
 * ============================================================================
 * FILE: src/context/SpotlightContext.tsx
 * PURPOSE: Controls open/close state and global keyboard shortcut listener for
 *          the Spotlight quick-search modal across the storefront.
 *
 * MODIFY THIS FILE WHEN:
 * - Changing the global keyboard shortcut that toggles Spotlight search
 * - Adding modal context helpers (e.g., pre-populating a search query)
 *
 * DO NOT MODIFY HERE FOR:
 * - Search ranking, filters, or Spotlight modal UI — edit src/components/layout/SpotlightSearchModal.tsx
 * ============================================================================
 */
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { SpotlightSearchModal } from "@/components/layout/SpotlightSearchModal";

interface SpotlightContextValue {
  openSpotlight: () => void;
  closeSpotlight: () => void;
}

const SpotlightContext = createContext<SpotlightContextValue | null>(null);

export function SpotlightProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const openSpotlight = useCallback(() => setIsOpen(true), []);
  const closeSpotlight = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    // [CONFIG]: Global keyboard shortcut (⌘K on macOS, Ctrl+K on Windows/Linux) to toggle Spotlight search
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const value = useMemo(
    () => ({ openSpotlight, closeSpotlight }),
    [openSpotlight, closeSpotlight]
  );

  return (
    <SpotlightContext.Provider value={value}>
      {children}
      <SpotlightSearchModal isOpen={isOpen} onClose={closeSpotlight} />
    </SpotlightContext.Provider>
  );
}

export function useSpotlight(): SpotlightContextValue {
  const ctx = useContext(SpotlightContext);
  if (!ctx) {
    throw new Error("useSpotlight must be used within SpotlightProvider");
  }
  return ctx;
}
