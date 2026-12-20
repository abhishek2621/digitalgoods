/**
 * ============================================================================
 * FILE: src/context/ToastContext.tsx
 * PURPOSE: Provides lightweight ephemeral toast notifications with automatic
 *          dismissal and floating top-center viewport placement.
 *
 * MODIFY THIS FILE WHEN:
 * - Adjusting toast auto-dismiss duration, max stack size, or screen placement
 * - Adding new toast tones/variants (e.g., error or warning styles)
 *
 * DO NOT MODIFY HERE FOR:
 * - Triggering toasts on specific user actions — edit the calling page or component
 * ============================================================================
 */
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/cn";

type ToastTone = "success" | "info";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const showToast = useCallback((message: string, tone: ToastTone = "success") => {
    const id = nextId.current++;
    // [CONFIG]: Keep up to 3 stacked toasts visible at once
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    // [CONFIG]: Auto-dismiss timeout in milliseconds (2400ms)
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 2400);
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* [CONFIG]: Floating toast stack placement (top-center, z-index 60) */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-4 left-1/2 z-[60] -translate-x-1/2 flex flex-col items-center gap-2 px-4 w-full max-w-sm"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              "animate-fade-up glass-panel inline-flex items-center gap-2 rounded-full bg-[var(--bg-glass-strong)] px-4 py-2 text-xs font-medium text-text-primary shadow-2xl"
            )}
          >
            {toast.tone === "success" ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-verified)]" />
            ) : (
              <Info className="h-3.5 w-3.5 shrink-0 text-accent-warm" />
            )}
            <span className="truncate">{toast.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
