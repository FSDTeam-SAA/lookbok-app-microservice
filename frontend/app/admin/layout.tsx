import type { Metadata } from "next";

// The dashboard is private: keep it out of search results and give it its own tab title.
export const metadata: Metadata = {
  title: "lookbook admin",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
