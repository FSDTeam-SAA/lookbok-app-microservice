export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-[960px] px-3 pb-16">{children}</div>;
}
