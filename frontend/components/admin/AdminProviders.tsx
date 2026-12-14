"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi } from "@/lib/admin-api";
import { ApiError, onUnauthorized } from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";

export { ToastProvider, useToast } from "@/components/ui/Toast";
export { ConfirmProvider, useConfirm } from "@/components/ui/Confirm";

// ---------- auth ----------
const AuthContext = createContext<{ email: string; logout: () => Promise<void> }>({
  email: "",
  logout: async () => {},
});
export const useAdmin = () => useContext(AuthContext);

/**
 * Verifies the session with the API; anything but a valid session → /admin/login.
 * Also catches a session that expires later (any 401 from the API) and sends the owner back to log in.
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const redirecting = useRef(false);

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

  useEffect(
    () =>
      onUnauthorized(() => {
        if (redirecting.current) return;
        redirecting.current = true;
        toast("Your session has ended. Please log in again.", "info", { id: "session" });
        router.replace("/admin/login");
      }),
    [router, toast],
  );

  const logout = useCallback(async () => {
    redirecting.current = true;
    await adminApi.logout().catch(() => {});
    router.replace("/admin/login");
  }, [router]);

  if (error) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div className="fade-in adm-panel max-w-sm p-6">
          <p className="text-3xl" aria-hidden="true">
            ☁
          </p>
          <p className="mt-2 font-semibold">Couldn&rsquo;t open the dashboard</p>
          <p className="mt-1 text-[15px] text-ash">{error}</p>
          <button
            type="button"
            className="adm-btn adm-btn-primary mt-5"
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
    return (
      <div className="grid min-h-dvh place-items-center text-ash" role="status">
        <div className="fade-in flex flex-col items-center gap-4">
          <span className="font-display text-4xl text-blood-400 drop-shadow-[0_0_14px_#e0454a88]">†</span>
          <span className="flex items-center gap-2.5 text-[15px]">
            <Spinner /> Opening your dashboard…
          </span>
        </div>
      </div>
    );
  }
  return <AuthContext.Provider value={{ email, logout }}>{children}</AuthContext.Provider>;
}
