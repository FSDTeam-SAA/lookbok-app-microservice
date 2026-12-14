/* eslint-disable @next/next/no-img-element -- Cloudinary thumbnails */
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminApi, type Stats } from "@/lib/admin-api";
import { errorMessage } from "@/lib/api";
import { imageUrl, videoPoster } from "@/lib/cloudinary";
import { formatCount, formatPostDate } from "@/lib/format";
import { CountUp } from "@/components/ui/CountUp";
import { ErrorPanel } from "@/components/admin/ErrorPanel";

function StatCard({ label, value, icon, delay }: { label: string; value: number | undefined; icon: string; delay: number }) {
  return (
    <div className="rise adm-panel relative overflow-hidden p-4" style={{ animationDelay: `${delay}ms` }}>
      <span aria-hidden="true" className="absolute -right-2 -top-3 text-6xl text-blood-800/60">
        {icon}
      </span>
      <p className="relative text-sm font-semibold text-ash">{label}</p>
      <p className="relative mt-1 font-display text-3xl text-ink">
        {value === undefined ? <span className="skeleton inline-block h-8 w-20 rounded align-middle" /> : <CountUp value={value} />}
      </p>
    </div>
  );
}

export default function OverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    adminApi
      .stats()
      .then((s) => {
        setStats(s);
        setError(null);
      })
      .catch((e) => setError(errorMessage(e)));
  }, [attempt]);

  const top = stats ? Math.max(1, ...stats.posts.map((p) => p.views)) : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="glow-title text-2xl">overview</h1>
        <Link href="/admin/posts/new" className="adm-btn adm-btn-primary">
          ＋ New post
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Total site visits" value={stats?.totalVisits} icon="👁" delay={0} />
        <StatCard label="Posts" value={stats?.totalPosts} icon="▦" delay={70} />
        <StatCard label="Total post views" value={stats?.totalViews} icon="✧" delay={140} />
      </div>
      <p className="adm-hint -mt-3">A visit counts once per visitor per browser session. A view counts when someone opens a post.</p>

      <section className="rise adm-panel overflow-hidden" style={{ animationDelay: "200ms" }}>
        <h2 className="border-b border-[#3a1215] px-4 py-3 font-bold">Views per post</h2>
        {error && <ErrorPanel message={error} onRetry={() => setAttempt((n) => n + 1)} bare />}
        {!stats && !error && (
          <div className="space-y-3 p-4" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="skeleton size-11 rounded-lg" />
                <div className="skeleton h-4 flex-1 rounded" />
              </div>
            ))}
          </div>
        )}
        {stats && stats.posts.length === 0 && (
          <p className="p-4 text-ash">
            No posts yet.{" "}
            <Link className="font-semibold text-blood-400 underline" href="/admin/posts/new">
              Create your first post
            </Link>
          </p>
        )}
        <ul>
          {stats?.posts.map((p, i) => {
            const thumb = p.mediaUrl ? (p.mediaType === "video" ? videoPoster(p.mediaUrl, 120) : imageUrl(p.mediaUrl, 120)) : "";
            return (
              <li key={p.id} className="fade-in border-b border-[#2a0d0f] last:border-b-0" style={{ animationDelay: `${Math.min(i, 12) * 35}ms` }}>
                <Link href={`/admin/posts/${p.id}`} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-[#1a0a0b]">
                  <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-blood-850 text-ash">
                    {thumb ? <img src={thumb} alt="" className="size-full object-cover" /> : p.type === "quote" ? "❝" : "¶"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{p.caption || <span className="text-ash">({p.type}, no caption)</span>}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-[#2a0d0f] sm:w-32" aria-hidden="true">
                        <div className="h-full rounded-full bg-gradient-to-r from-blood-600 to-blood-400" style={{ width: `${(p.views / top) * 100}%` }} />
                      </div>
                      <p className="shrink-0 text-xs text-ash">{formatPostDate(p.postedAt)}</p>
                    </div>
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
