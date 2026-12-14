"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";

// ---------- auth ----------
const AuthContext = createContext<{ email: string; logout: () => Promise<void> }>({
  email: "",
  logout: async () => {},
});
export const useAdmin = () => useContext(AuthContext);

/** Verifies the session with the API; anything but a valid session → /admin/login. */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminApi
      .me()
      .then((r) => !cancelled && setEmail(r.email))
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) router.replace("/admin/login");
        else setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [router, attempt]);

  const logout = useCallback(async () => {
    await adminApi.logout().catch(() => {});
    router.replace("/admin/login");
  }, [router]);

  if (error) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <p className="text-ash">{error}</p>
          <button
            type="button"
            className="adm-btn mt-4"
            onClick={() => {
              setError(null);
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }
  if (!email) {
    return <div className="grid min-h-dvh place-items-center text-ash">Loading…</div>;
  }
  return <AuthContext.Provider value={{ email, logout }}>{children}</AuthContext.Provider>;
}

// ---------- toasts ----------
interface Toast {
  id: number;
  text: string;
  tone: "ok" | "error";
}
const ToastContext = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);
  const push = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = nextId.current++;
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === "error" ? 6000 : 3000);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={`pointer-events-auto max-w-md rounded-xl border px-4 py-3 text-[15px] font-semibold shadow-xl ${
              t.tone === "error" ? "border-blood-400 bg-blood-800 text-white" : "border-[#2f6b3a] bg-[#0f2414] text-[#c9f5d2]"
            }`}
          >
            {t.tone === "error" ? "⚠ " : "✓ "}
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// ---------- confirm dialog ----------
interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
}
const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const confirm = useCallback(
    (o: ConfirmOptions) => new Promise<boolean>((resolve) => setState({ ...o, resolve })),
    [],
  );
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };

  useEffect(() => {
    if (!state) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        state.resolve(false);
        setState(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [state]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/75 p-4" onClick={() => close(false)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="adm-panel w-full max-w-sm p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="confirm-title" className="text-lg font-bold">
              {state.title}
            </h2>
            {state.message && <p className="mt-2 text-ash">{state.message}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button ref={cancelRef} type="button" className="adm-btn" onClick={() => close(false)}>
                Cancel
              </button>
              <button type="button" className="adm-btn adm-btn-primary" onClick={() => close(true)}>
                {state.confirmLabel ?? "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
