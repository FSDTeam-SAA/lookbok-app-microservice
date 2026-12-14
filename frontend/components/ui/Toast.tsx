"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

export type ToastTone = "ok" | "error" | "info";

export interface ToastOptions {
  /** ms before it disappears (paused while hovered). */
  duration?: number;
  action?: { label: string; onClick: () => void };
  /** Replaces an existing toast with the same id instead of stacking (e.g. "offline"). */
  id?: string;
}

interface ToastItem extends ToastOptions {
  key: number;
  text: string;
  tone: ToastTone;
  leaving: boolean;
}

type ToastFn = (text: string, tone?: ToastTone, options?: ToastOptions) => void;

const ToastContext = createContext<ToastFn>(() => {});
export const useToast = () => useContext(ToastContext);

const ICON: Record<ToastTone, string> = { ok: "✓", error: "!", info: "✧" };
const MAX = 4;

export function ToastProvider({ children, placement = "bottom" }: { children: React.ReactNode; placement?: "bottom" | "bottom-raised" }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextKey = useRef(1);

  const dismiss = useCallback((key: number) => {
    setItems((list) => list.map((t) => (t.key === key ? { ...t, leaving: true } : t)));
  }, []);
  const remove = useCallback((key: number) => setItems((list) => list.filter((t) => t.key !== key)), []);

  const push = useCallback<ToastFn>((text, tone = "ok", options = {}) => {
    const key = nextKey.current++;
    setItems((list) => {
      const rest = options.id ? list.filter((t) => t.id !== options.id) : list;
      return [...rest, { key, text, tone, leaving: false, ...options }].slice(-MAX);
    });
  }, []);

  const value = useMemo(() => push, [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 z-[60] flex flex-col items-center gap-2 px-4 ${
          placement === "bottom-raised" ? "bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.5rem)]" : "bottom-[max(1rem,env(safe-area-inset-bottom))]"
        }`}
      >
        {items.map((t) => (
          <div
            key={t.key}
            role={t.tone === "error" ? "alert" : "status"}
            className={`toast toast-${t.tone} pointer-events-auto ${t.leaving ? "toast-leaving" : ""}`}
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget && t.leaving) remove(t.key);
            }}
          >
            <span className="toast-icon" aria-hidden="true">
              {ICON[t.tone]}
            </span>
            <p className="min-w-0 flex-1 text-[15px] leading-snug font-semibold">{t.text}</p>
            {t.action && (
              <button
                type="button"
                className="toast-action"
                onClick={() => {
                  t.action!.onClick();
                  dismiss(t.key);
                }}
              >
                {t.action.label}
              </button>
            )}
            <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => dismiss(t.key)}>
              ×
            </button>
            <span
              className="toast-bar"
              aria-hidden="true"
              style={{ "--toast-ms": `${t.duration ?? (t.tone === "error" ? 6500 : 3500)}ms` } as React.CSSProperties}
              onAnimationEnd={(e) => {
                e.stopPropagation();
                dismiss(t.key);
              }}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
