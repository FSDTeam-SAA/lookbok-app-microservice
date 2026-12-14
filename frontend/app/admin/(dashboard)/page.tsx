/* eslint-disable @next/next/no-img-element -- Cloudinary thumbnails */
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminApi, type Stats } from "@/lib/admin-api";
import { imageUrl, videoPoster } from "@/lib/cloudinary";
import { formatCount, formatPostDate } from "@/lib/format";

function StatCard({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="adm-panel p-4">
      <p className="text-sm font-semibold text-ash">{label}</p>
      <p className="mt-1 font-display text-3xl text-ink">{value === undefined ? "…" : formatCount(value)}</p>
    </div>
  );
}

export default function OverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi.stats().then(setStats).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="glow-title text-2xl">overview</h1>
        <Link href="/admin/posts/new" className="adm-btn adm-btn-primary">
          ＋ New post
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Total site visits" value={stats?.totalVisits} />
        <StatCard label="Posts" value={stats?.totalPosts} />
        <StatCard label="Total post views" value={stats?.totalViews} />
      </div>
      <p className="adm-hint -mt-3">A visit counts once per visitor per browser session. A view counts when someone opens a post.</p>

      <section className="adm-panel overflow-hidden">
        <h2 className="border-b border-[#3a1215] px-4 py-3 font-bold">Views per post</h2>
        {error && <p className="p-4 text-[#ff8a8e]">{error}</p>}
        {!stats && !error && <p className="p-4 text-ash">Loading…</p>}
        {stats && stats.posts.length === 0 && (
          <p className="p-4 text-ash">
            No posts yet.{" "}
            <Link className="font-semibold text-blood-400 underline" href="/admin/posts/new">
              Create your first post
            </Link>
          </p>
        )}
        <ul>
          {stats?.posts.map((p) => {
            const thumb = p.mediaUrl ? (p.mediaType === "video" ? videoPoster(p.mediaUrl, 120) : imageUrl(p.mediaUrl, 120)) : "";
            return (
              <li key={p.id} className="border-b border-[#2a0d0f] last:border-b-0">
                <Link href={`/admin/posts/${p.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#1a0a0b]">
                  <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-blood-850 text-ash">
                    {thumb ? <img src={thumb} alt="" className="size-full object-cover" /> : p.type === "quote" ? "❝" : "¶"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{p.caption || <span className="text-ash">({p.type}, no caption)</span>}</p>
                    <p className="text-xs text-ash">{formatPostDate(p.postedAt)}</p>
                  </div>
                  <span className="shrink-0 font-bold tabular-nums">👁 {formatCount(p.views)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
