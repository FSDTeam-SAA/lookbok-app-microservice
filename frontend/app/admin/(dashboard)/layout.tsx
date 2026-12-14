export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <aside className="w-56 border-r border-line p-4">sidebar</aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
