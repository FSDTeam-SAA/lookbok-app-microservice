"use client";

import { AuthGuard, ConfirmProvider, ToastProvider } from "@/components/admin/AdminProviders";
import { Sidebar, Topbar } from "@/components/admin/Sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <ToastProvider>
        <ConfirmProvider>
          <div className="min-h-dvh bg-blood-950/60">
            <Topbar />
            <div className="mx-auto flex max-w-6xl flex-col md:flex-row">
              <Sidebar />
              <main className="min-w-0 flex-1 px-4 pb-24 pt-4 md:px-6 md:pt-6">{children}</main>
            </div>
          </div>
        </ConfirmProvider>
      </ToastProvider>
    </AuthGuard>
  );
}
