"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Spinner } from "@/components/ui/Spinner";
import { useAdmin } from "./AdminProviders";

const NAV = [
  { href: "/admin", label: "Overview", icon: "◈" },
  { href: "/admin/posts", label: "Posts", icon: "▦" },
  { href: "/admin/posts/new", label: "New post", icon: "＋" },
  { href: "/admin/categories", label: "Bubbles", icon: "◉" },
  { href: "/admin/profile", label: "Profile", icon: "☺" },
  { href: "/admin/music", label: "Music", icon: "♪" },
];

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  if (href === "/admin/posts") return pathname === "/admin/posts" || /^\/admin\/posts\/(?!new)/.test(pathname);
  return pathname.startsWith(href);
}

/** Left sidebar on desktop; horizontal scrolling tab bar on phones. */
export function Sidebar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="md:w-56 md:shrink-0">
      <ul className="no-scrollbar flex gap-1 overflow-x-auto px-3 py-2 md:sticky md:top-20 md:flex-col md:px-3 md:py-4">
        {NAV.map((n) => {
          const active = isActive(pathname, n.href);
          return (
            <li key={n.href} className="shrink-0">
              <Link
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-2.5 rounded-lg px-3.5 py-2 text-[15px] font-semibold whitespace-nowrap transition-colors duration-150 ${
                  active ? "bg-blood-700 text-white shadow-[inset_0_1px_0_#ffffff22,0_0_14px_#e0454a33]" : "text-ash hover:bg-blood-850 hover:text-ink"
                }`}
              >
                <span aria-hidden="true" className="w-4 text-center">
                  {n.icon}
                </span>
                {n.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Topbar() {
  const { email, logout } = useAdmin();
  const [leaving, setLeaving] = useState(false);
  return (
    <header className="titlebar sticky top-0 z-30 flex items-center gap-3 rounded-none border-x-0 border-t-0 px-4 py-2.5">
      <span className="font-display text-ink">†</span>
      <span className="min-w-0 flex-1 truncate font-display text-[15px] text-ink">lookbook admin</span>
      <span className="hidden truncate text-sm text-ink/80 sm:inline">{email}</span>
      <a href="/" target="_blank" rel="noopener" className="adm-btn adm-btn-sm">
        View site ↗
      </a>
      <button
        type="button"
        disabled={leaving}
        onClick={() => {
          setLeaving(true);
          logout();
        }}
        className="adm-btn adm-btn-sm"
      >
        {leaving && <Spinner />}
        Log out
      </button>
    </header>
  );
}
