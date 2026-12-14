"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminApi } from "@/lib/admin-api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Already logged in? Go straight to the dashboard.
  useEffect(() => {
    adminApi
      .me()
      .then(() => router.replace("/admin"))
      .catch(() => {});
  }, [router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await adminApi.login(email, password);
      router.replace("/admin");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="titlebar mb-6 flex items-center gap-3 rounded-2xl px-4 py-2.5">
          <span className="font-display text-ink">†</span>
          <span className="font-display text-[15px] text-ink">lookbook admin</span>
        </div>
        <form onSubmit={submit} className="adm-panel space-y-4 p-5" noValidate>
          <h1 className="glow-title text-2xl">log in</h1>
          <div>
            <label htmlFor="email" className="adm-label">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              className="adm-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="password" className="adm-label">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              className="adm-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="rounded-lg border border-blood-500 bg-blood-850 px-3 py-2 text-[15px] text-white">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy || !email || !password} className="adm-btn adm-btn-primary w-full">
            {busy ? "Logging in…" : "Log in"}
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
