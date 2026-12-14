/* eslint-disable @next/next/no-img-element -- Cloudinary thumbnails */
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { imageUrl, videoPoster } from "@/lib/cloudinary";
import { formatCount, formatPostDate } from "@/lib/format";
import { useConfirm, useToast } from "@/components/admin/AdminProviders";
import type { Category, Post } from "@/lib/types";

const TYPE_LABEL = { photo: "Photo", video: "Video", text: "Text", quote: "Quote" } as const;

export default function PostsPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .posts()
      .then((p) => {
        setPosts(p.posts);
        setCursor(p.nextCursor);
      })
      .catch((e) => setError(e.message));
    adminApi.categories().then(setCategories).catch(() => {});
  }, []);

  const more = async () => {
    setLoadingMore(true);
    try {
      const p = await adminApi.posts(cursor);
      setPosts((prev) => [...(prev ?? []), ...p.posts]);
      setCursor(p.nextCursor);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setLoadingMore(false);
    }
  };

  const remove = async (post: Post) => {
    const ok = await confirm({
      title: "Delete this post?",
      message: `"${(post.caption || TYPE_LABEL[post.type]).slice(0, 60)}" will disappear from your lookbook. This can't be undone.`,
    });
    if (!ok) return;
    try {
      await adminApi.deletePost(post.id);
      setPosts((prev) => prev?.filter((p) => p.id !== post.id) ?? prev);
      toast("Post deleted");
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const catName = (id: string | null) => categories.find((c) => c.id === id)?.name;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="glow-title text-2xl">posts</h1>
        <Link href="/admin/posts/new" className="adm-btn adm-btn-primary">
          ＋ New post
        </Link>
      </div>

      {error && <p className="text-[#ff8a8e]">{error}</p>}
      {!posts && !error && <p className="text-ash">Loading…</p>}
      {posts?.length === 0 && (
        <div className="adm-panel p-6 text-center text-ash">
          <p>No posts yet.</p>
          <Link href="/admin/posts/new" className="adm-btn adm-btn-primary mt-4">
            Create your first post
          </Link>
        </div>
      )}

      <ul className="space-y-2">
        {posts?.map((p) => {
          const thumb = p.mediaUrl ? (p.type === "video" ? videoPoster(p.mediaUrl, 160) : imageUrl(p.mediaUrl, 160)) : "";
          return (
            <li key={p.id} className="adm-panel flex items-center gap-3 p-2.5 pr-3">
              <Link href={`/admin/posts/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-blood-850 text-2xl text-ash">
                  {thumb ? <img src={thumb} alt="" className="size-full object-cover" /> : p.type === "quote" ? "❝" : "¶"}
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
          {loadingMore ? "Loading…" : "Load more"}
        </button>
      )}
    </div>
  );
}
