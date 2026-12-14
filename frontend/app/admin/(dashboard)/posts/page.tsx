/* eslint-disable @next/next/no-img-element -- Cloudinary thumbnails */
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { errorMessage } from "@/lib/api";
import { imageUrl, videoPoster } from "@/lib/cloudinary";
import { formatCount, formatPostDate } from "@/lib/format";
import { useConfirm, useToast } from "@/components/admin/AdminProviders";
import { ErrorPanel } from "@/components/admin/ErrorPanel";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import type { Category, Post } from "@/lib/types";

const TYPE_LABEL = { photo: "Photo", video: "Video", text: "Text", quote: "Quote" } as const;

export default function PostsPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    adminApi
      .posts()
      .then((p) => {
        setPosts(p.posts);
        setCursor(p.nextCursor);
        setError(null);
      })
      .catch((e) => !ctrl.signal.aborted && setError(errorMessage(e)));
    adminApi.categories().then(setCategories).catch(() => {});
    return () => ctrl.abort();
  }, [attempt]);

  const more = async () => {
    setLoadingMore(true);
    try {
      const p = await adminApi.posts(cursor);
      setPosts((prev) => {
        const seen = new Set((prev ?? []).map((x) => x.id));
        return [...(prev ?? []), ...p.posts.filter((x) => !seen.has(x.id))];
      });
      setCursor(p.nextCursor);
    } catch (e) {
      toast(errorMessage(e), "error", { action: { label: "Retry", onClick: more } });
    } finally {
      setLoadingMore(false);
    }
  };

  const remove = async (post: Post) => {
    const ok = await confirm({
      title: "Delete this post?",
      message: `"${(post.caption || TYPE_LABEL[post.type]).slice(0, 60)}" will disappear from your lookbook. This can't be undone.`,
      confirmLabel: "Delete post",
      busyLabel: "Deleting…",
      action: () => adminApi.deletePost(post.id),
    });
    if (!ok) return;
    // let the row fade out, then drop it
    setRemoving(post.id);
    setTimeout(() => {
      setPosts((prev) => prev?.filter((p) => p.id !== post.id) ?? prev);
      setRemoving(null);
    }, 220);
    toast("Post deleted");
  };

  const catName = (id: string | null) => categories.find((c) => c.id === id)?.name;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="glow-title text-2xl">posts</h1>
          {posts && posts.length > 0 && (
            <p className="mt-0.5 text-sm text-ash">
              {posts.length}
              {cursor ? "+" : ""} post{posts.length === 1 ? "" : "s"}
            </p>
          )}
        </div>
        <Link href="/admin/posts/new" className="adm-btn adm-btn-primary">
          ＋ New post
        </Link>
      </div>

      {error && <ErrorPanel message={error} onRetry={() => setAttempt((n) => n + 1)} />}
      {!posts && !error && <SkeletonRows rows={5} />}
      {posts?.length === 0 && (
        <div className="fade-in adm-panel p-8 text-center text-ash">
          <p className="text-4xl" aria-hidden="true">
            ✧
          </p>
          <p className="mt-2 text-lg font-semibold text-ink">No posts yet</p>
          <p className="mt-1">Your lookbook is empty. Add your first look!</p>
          <Link href="/admin/posts/new" className="adm-btn adm-btn-primary mt-5">
            Create your first post
          </Link>
        </div>
      )}

      <ul className="space-y-2">
        {posts?.map((p, i) => {
          const thumb = p.mediaUrl ? (p.type === "video" ? videoPoster(p.mediaUrl, 160) : imageUrl(p.mediaUrl, 160)) : "";
          return (
            <li
              key={p.id}
              className={`fade-in adm-panel flex items-center gap-3 p-2.5 pr-3 transition-[opacity,transform,border-color] duration-200 hover:border-[#5a1a1e] ${
                removing === p.id ? "pointer-events-none translate-x-4 opacity-0" : ""
              }`}
              style={{ animationDelay: `${Math.min(i % 30, 10) * 35}ms` }}
            >
              <Link href={`/admin/posts/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-blood-850 text-2xl text-ash">
                  {thumb ? <img src={thumb} alt="" loading="lazy" className="size-full object-cover" /> : p.type === "quote" ? "❝" : "¶"}
                  {p.type === "video" && thumb && (
                    <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1 text-[10px] font-bold text-ink">▶</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.caption || <span className="text-ash">(no caption)</span>}</p>
                  <p className="mt-0.5 truncate text-sm text-ash">
                    {TYPE_LABEL[p.type]} · {formatPostDate(p.postedAt)}
                    {catName(p.category) ? ` · ${catName(p.category)}` : ""} · 👁 {formatCount(p.views)}
                  </p>
                  {p.tags.length > 0 && <p className="truncate text-sm text-blood-400">{p.tags.map((t) => `#${t}`).join(" ")}</p>}
                </div>
              </Link>
              <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
                <Link href={`/admin/posts/${p.id}`} className="adm-btn adm-btn-sm">
                  Edit
                </Link>
                <button type="button" className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => remove(p)}>
                  Delete
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {cursor && (
        <button type="button" className="adm-btn w-full" onClick={more} disabled={loadingMore}>
          {loadingMore ? (
            <>
              <Spinner /> Loading…
            </>
          ) : (
            "Load more"
          )}
        </button>
      )}
    </div>
  );
}
