"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminApi } from "@/lib/admin-api";
import { errorMessage } from "@/lib/api";
import { PasswordInput } from "@/components/admin/PasswordInput";
import { Spinner } from "@/components/ui/Spinner";

const noop = () => () => {};
/** false during SSR + hydration, true once React is running in the browser. */
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

export default function LoginPage() {
  const hydrated = useHydrated();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fails, setFails] = useState(0);

  // Already logged in? Go straight to the dashboard.
  useEffect(() => {
    adminApi
      .me()
      .then(() => router.replace("/admin"))
      .catch(() => {});
  }, [router]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Uncontrolled fields, read from the form: values typed or autofilled before React hydrates
    // (or autofill that fires no input events, e.g. iOS Keychain) are never lost.
    const form = new FormData(e.currentTarget);
    const emailValue = String(form.get("email") ?? "").trim();
    const passwordValue = String(form.get("password") ?? "");
    if (!emailValue || !passwordValue) {
      setError("Please enter your email and password.");
      setFails((n) => n + 1);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await adminApi.login(emailValue, passwordValue);
      router.replace("/admin");
    } catch (err) {
      setError(errorMessage(err));
      setFails((n) => n + 1);
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="rise titlebar mb-6 flex items-center gap-3 rounded-2xl px-4 py-2.5">
          <span className="font-display text-ink">†</span>
          <span className="font-display text-[15px] text-ink">lookbook admin</span>
        </div>
        <form method="post" onSubmit={submit} className="rise adm-panel space-y-4 p-5 shadow-[0_24px_60px_#0009]" style={{ animationDelay: "80ms" }} noValidate>
          <h1 className="glow-title text-2xl">log in</h1>
          <div>
            <label htmlFor="email" className="adm-label">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              className="adm-input"
            />
          </div>
          <div>
            <label htmlFor="password" className="adm-label">
              Password
            </label>
            <PasswordInput id="password" name="password" autoComplete="current-password" required />
          </div>
          {error && (
            <p key={fails} role="alert" className="shake rounded-lg border border-blood-500 bg-blood-850 px-3 py-2 text-[15px] text-white">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy || !hydrated} className="adm-btn adm-btn-primary w-full">
            {busy && <Spinner />}
            {!hydrated ? "Loading…" : busy ? "Logging in…" : "Log in"}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-ash-dim">
          <Link href="/" className="hover:text-ink">
            ← back to the lookbook
          </Link>
        </p>
      </div>
    </main>
  );
}
